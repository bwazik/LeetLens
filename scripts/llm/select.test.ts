import { describe, expect, it } from "vitest";
import { LlmExhaustedError } from "./types";
import {
  CAP_MS,
  RUN_CALL_BUDGET,
  RUN_DEADLINE_MS,
  routerTiersFromEnv,
  selectClient,
} from "./select";

const GROQ_OK = JSON.stringify({
  choices: [{ message: { content: "ok" }, finish_reason: "stop" }],
  usage: { prompt_tokens: 5, completion_tokens: 2 },
});

/** A fetch that answers 429 with Retry-After once, then a good OpenAI-style reply. */
function flakyGroq() {
  const urls: string[] = [];
  const fetcher = async (url: string): Promise<Response> => {
    urls.push(url);
    if (urls.length === 1)
      return new Response("rate limit reached", {
        status: 429,
        headers: { "Retry-After": "1" },
      });
    return new Response(GROQ_OK, { status: 200 });
  };
  return { urls, fetcher: fetcher as typeof fetch };
}

describe("routerTiersFromEnv", () => {
  it("carries the router metadata in the chain's order", () => {
    const tiers = routerTiersFromEnv({
      GEMINI_API_KEY: "g",
      GROQ_API_KEY: "q",
      OPENCODE_API_KEY: "o",
    });
    expect(tiers.map((tier) => [tier.name, tier.tier])).toEqual([
      ["gemini/gemini-2.5-flash", 1],
      ["groq/openai/gpt-oss-120b", 2],
      ["groq/qwen/qwen3.8-27b", 3],
      ["opencode/claude-haiku-5-5", 4],
    ]);
    expect(tiers[0]).toMatchObject({
      provider: "gemini",
      model: "gemini-2.5-flash",
      limits: { tpm: 250_000 },
      capMs: CAP_MS.gemini,
    });
    expect(tiers[1]).toMatchObject({
      provider: "groq",
      model: "openai/gpt-oss-120b",
      limits: { tpm: 8_000, tpd: 200_000 },
      capMs: CAP_MS.groq,
    });
    // OpenCode has no known limits, so it is never skipped for pace.
    expect(tiers[3].limits).toBeUndefined();
    expect(tiers[3].capMs).toBe(CAP_MS.opencode);
  });
});

describe("selectClient", () => {
  const env = { OPENCODE_API_KEY: "o" };
  const request = { prompt: "say ok", maxTokens: 16 };

  it("defaults to the v1 chain when ROUTER is unset: no wait-and-retry on a minute limit", async () => {
    const { urls, fetcher } = flakyGroq();
    const client = selectClient(env, { fetcher });
    await expect(client.generate(request)).rejects.toThrow(LlmExhaustedError);
    // The chain fails over at once, and with one tier that means one request.
    expect(urls).toHaveLength(1);
  });

  it("stays v1 when ROUTER is anything but v2", async () => {
    const { urls, fetcher } = flakyGroq();
    const client = selectClient({ ...env, ROUTER: "v1" }, { fetcher });
    await expect(client.generate(request)).rejects.toThrow(LlmExhaustedError);
    expect(urls).toHaveLength(1);
  });

  it("ROUTER=v2 waits out a short Retry-After and retries the same tier", async () => {
    const { urls, fetcher } = flakyGroq();
    const slept: number[] = [];
    let at = Date.parse("2026-12-05T12:00:00Z");
    const client = selectClient(
      { ...env, ROUTER: "v2" },
      {
        fetcher,
        routerOptions: {
          now: () => at,
          sleep: async (ms: number) => {
            slept.push(ms);
            at += ms;
          },
        },
      },
    );
    const result = await client.generate(request);
    expect(result.text).toBe("ok");
    expect(urls).toHaveLength(2);
    expect(slept).toEqual([1000]);
  });

  it("gives the router an 8-minute deadline and a 6-call budget", async () => {
    const fetcher = (() =>
      Promise.resolve(new Response("down", { status: 503 }))) as unknown as typeof fetch;
    let at = Date.parse("2026-12-05T12:00:00Z");
    const client = selectClient(
      { ...env, ROUTER: "v2" },
      {
        fetcher,
        routerOptions: {
          now: () => at,
          sleep: async (ms: number) => {
            at += ms;
          },
        },
      },
    );
    // One tier on a 503: one retry, then a 5-minute circuit; the budget and
    // deadline come from the constants, so the run ends exhausted, not hanging.
    await expect(client.generate(request)).rejects.toThrow(LlmExhaustedError);
    expect(RUN_DEADLINE_MS).toBe(8 * 60_000);
    expect(RUN_CALL_BUDGET).toBe(6);
  });
});
