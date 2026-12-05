import { describe, expect, it } from "vitest";
import { classify } from "./providers";
import { memoryLedger } from "./pacing";
import { router, RouterStopped, type CallRecord, type RouterTier } from "./router";
import {
  LlmExhaustedError,
  LlmServiceError,
  type LlmClient,
  type LlmRequest,
  type LlmResult,
} from "./types";

const START = Date.parse("2026-12-05T12:00:00Z");

/** A clock the test moves, and a sleep that only moves it. */
function clock() {
  let at = START;
  const slept: number[] = [];
  return {
    now: () => at,
    sleep: async (ms: number) => {
      slept.push(ms);
      at += ms;
    },
    advance: (ms: number) => {
      at += ms;
    },
    slept,
  };
}

type Step = LlmResult | Error;
function scripted(steps: Step[]): LlmClient & { calls: LlmRequest[] } {
  const calls: LlmRequest[] = [];
  return {
    calls,
    async generate(request) {
      calls.push(request);
      const step = steps.shift();
      if (!step) throw new Error("the script ran out");
      if (step instanceof Error) throw step;
      return step;
    },
  };
}
const ok = (text = "ok", model = "m"): LlmResult => ({
  text,
  provider: "p",
  model,
  usage: { input: 100, output: 50 },
  finishReason: "stop",
});
const tier = (name: string, client: LlmClient, extra: Partial<RouterTier> = {}): RouterTier => ({
  name,
  provider: name.split("/")[0],
  model: name,
  tier: 1,
  client,
  capMs: 45_000,
  ...extra,
});
const outage = () => classify("p", 503, "overloaded");
const request: LlmRequest = { prompt: "hello", maxTokens: 1000 };

describe("OUTAGE: one retry on the same tier, then a circuit", () => {
  it("retries a 503 on the same tier after 1 to 2 seconds, without touching the next tier", async () => {
    const c = clock();
    const a = scripted([outage(), ok("from a")]);
    const b = scripted([ok("from b")]);
    const client = router([tier("a/x", a), tier("b/y", b)], { ...c, jitter: () => 0.5 });
    expect((await client.generate(request)).text).toBe("from a");
    expect(a.calls).toHaveLength(2);
    expect(b.calls).toHaveLength(0);
    expect(c.slept).toEqual([1500]);
  });

  it("a second failure fails over and keeps the tier out for 5 minutes", async () => {
    const c = clock();
    const a = scripted([outage(), outage(), ok("a is back")]);
    const b = scripted([ok("b1"), ok("b2")]);
    const client = router([tier("a/x", a), tier("b/y", b)], { ...c, jitter: () => 0 });
    expect((await client.generate(request)).text).toBe("b1");
    expect((await client.generate(request)).text).toBe("b2");
    expect(a.calls).toHaveLength(2); // the second call never went to a
    c.advance(5 * 60_000 + 1);
    expect((await client.generate(request)).text).toBe("a is back");
  });
});

describe("RATE_MINUTE: cool and fail over", () => {
  it("fails over at once on a 429 and does not call that tier again until Retry-After has passed", async () => {
    const c = clock();
    const a = scripted([
      classify("a", 429, "Rate limit: requests per minute", "30"),
      ok("a again"),
    ]);
    const b = scripted([ok("b1"), ok("b2")]);
    const client = router([tier("a/x", a), tier("b/y", b)], c);
    expect((await client.generate(request)).text).toBe("b1");
    expect(c.slept).toEqual([]);
    expect((await client.generate(request)).text).toBe("b2");
    expect(a.calls).toHaveLength(1);
    c.advance(30_001);
    expect((await client.generate(request)).text).toBe("a again");
  });

  it("with no other tier, waits out a Retry-After under 20 seconds and tries again", async () => {
    const c = clock();
    const a = scripted([
      classify("a", 429, "Rate limit: requests per minute", "5"),
      ok("worth the wait"),
    ]);
    const client = router([tier("a/x", a)], c);
    expect((await client.generate(request)).text).toBe("worth the wait");
    expect(c.slept).toEqual([5000]);
  });

  it("with no other tier, does not wait for a long Retry-After", async () => {
    const c = clock();
    const a = scripted([classify("a", 429, "Rate limit: requests per minute", "45")]);
    const client = router([tier("a/x", a)], c);
    await expect(client.generate(request)).rejects.toBeInstanceOf(LlmExhaustedError);
    expect(c.slept).toEqual([]);
  });
});

describe("RATE_DAY and AUTH", () => {
  it("a daily limit puts the tier out until the next UTC midnight", async () => {
    const c = clock();
    const a = scripted([classify("a", 429, "tokens per day (TPD) reached"), ok("next day")]);
    const b = scripted([ok("b1"), ok("b2")]);
    const client = router([tier("a/x", a), tier("b/y", b)], c);
    await client.generate(request);
    c.advance(11 * 3_600_000); // 23:00 UTC, still the same day
    expect((await client.generate(request)).text).toBe("b2");
    c.advance(2 * 3_600_000); // 01:00 UTC next day
    expect((await client.generate(request)).text).toBe("next day");
  });

  it("a 401 disables the tier for the rest of the run", async () => {
    const c = clock();
    const a = scripted([classify("a", 401, "bad key"), ok("never")]);
    const b = scripted([ok("b1"), ok("b2")]);
    const client = router([tier("a/x", a), tier("b/y", b)], c);
    await client.generate(request);
    c.advance(24 * 3_600_000);
    await client.generate(request);
    expect(a.calls).toHaveLength(1);
  });
});

describe("pacing inside the router", () => {
  it("skips a tier that is over its minute limit without calling it and without waiting", async () => {
    const c = clock();
    const ledger = memoryLedger([{ tier: "groq/x", at: START - 10_000, tokens: 7_500 }]);
    const g = scripted([ok("never")]);
    const next = scripted([ok("next tier")]);
    const client = router(
      [tier("groq/x", g, { limits: { tpm: 8_000, tpd: 200_000 } }), tier("opencode/y", next)],
      { ...c, ledger },
    );
    expect((await client.generate(request)).text).toBe("next tier");
    expect(g.calls).toHaveLength(0);
    expect(c.slept).toEqual([]);
  });

  it("skips a tier whose day is spent, and records what each call used", async () => {
    const c = clock();
    const ledger = memoryLedger([{ tier: "groq/x", at: START - 3_600_000, tokens: 199_500 }]);
    const g = scripted([ok("never")]);
    const next = scripted([ok("next tier")]);
    const client = router(
      [tier("groq/x", g, { limits: { tpm: 8_000, tpd: 200_000 } }), tier("opencode/y", next)],
      { ...c, ledger },
    );
    await client.generate(request);
    expect(g.calls).toHaveLength(0);
    expect(ledger.entries("opencode/y", 0)).toEqual([{ at: START, tokens: 150 }]);
  });
});

describe("deadlines and the call budget", () => {
  it("gives a call the smaller of the tier cap and the time left minus 5 seconds", async () => {
    const c = clock();
    const a = scripted([ok(), ok()]);
    const client = router([tier("a/x", a, { capMs: 45_000 })], {
      ...c,
      deadlineAt: START + 60_000,
    });
    await client.generate(request);
    c.advance(30_000);
    await client.generate(request);
    expect(a.calls.map((call) => call.timeoutMs)).toEqual([45_000, 25_000]);
  });

  it("does not start a call with under 5 seconds left", async () => {
    const c = clock();
    const a = scripted([ok()]);
    const client = router([tier("a/x", a)], { ...c, deadlineAt: START + 4_000 });
    await expect(client.generate(request)).rejects.toMatchObject({ reason: "deadline" });
    expect(a.calls).toHaveLength(0);
  });

  it("stops at the call budget, counting retries", async () => {
    const c = clock();
    const a = scripted([outage(), ok(), ok()]);
    const client = router([tier("a/x", a)], { ...c, callBudget: 2, jitter: () => 0 });
    await client.generate(request); // two requests: the 503 and the answer
    const stopped = client.generate(request);
    await expect(stopped).rejects.toBeInstanceOf(RouterStopped);
    await expect(stopped).rejects.toMatchObject({ reason: "budget" });
  });
});

describe("what a call leaves behind", () => {
  it("reports each request with its class, tokens, latency and the model the reply named", async () => {
    const c = clock();
    const seen: CallRecord[] = [];
    const a = scripted([outage(), ok("done", "resolved-model-1")]);
    const client = router([tier("a/x", a)], { ...c, jitter: () => 0, onCall: (r) => seen.push(r) });
    await client.generate({ ...request, meta: { stage: "draft", attempt: 1, promptHash: "abc" } });
    expect(seen).toHaveLength(2);
    expect(seen[0]).toMatchObject({
      errorClass: "OUTAGE",
      stage: "draft",
      attempt: 1,
      promptHash: "abc",
    });
    expect(seen[1]).toMatchObject({
      resolvedModel: "resolved-model-1",
      promptTokens: 100,
      completionTokens: 50,
      finishReason: "stop",
    });
    expect(seen[1].errorClass).toBeUndefined();
  });

  it("marks a reply cut at the cap TRUNCATED but still returns it", async () => {
    const seen: CallRecord[] = [];
    const a = scripted([{ ...ok("cut"), finishReason: "length" }]);
    const client = router([tier("a/x", a)], { ...clock(), onCall: (r) => seen.push(r) });
    expect((await client.generate(request)).text).toBe("cut");
    expect(seen[0].errorClass).toBe("TRUNCATED");
  });

  it("lists every tier's failure when all are out", async () => {
    const c = clock();
    const a = scripted([
      new LlmServiceError("a down", "a", 500),
      new LlmServiceError("a down", "a", 500),
    ]);
    const client = router([tier("a/x", a)], { ...c, jitter: () => 0 });
    await expect(client.generate(request)).rejects.toThrow(/a\/x: a down/);
  });
});
