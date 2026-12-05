import { describe, expect, it } from "vitest";
import { utcDayStart } from "./pacing";
import type { RouterTier } from "./router";
import {
  callRow,
  loadLedger,
  memoryTelemetry,
  supabaseRest,
  supabaseStates,
  supabaseTelemetry,
} from "./telemetry";

interface Captured {
  url: string;
  init: RequestInit;
}

/** A fetch that records every call and answers from a script keyed on method + path. */
function fakeRest(replies: Record<string, { status?: number; body?: string }> = {}) {
  const calls: Captured[] = [];
  const fetchImpl = async (url: string, init: RequestInit): Promise<Response> => {
    calls.push({ url, init });
    const key = (init.method ?? "GET") + " " + url.split("/rest/v1/")[1];
    const reply = replies[key] ?? { status: 200, body: "[]" };
    return new Response(reply.body ?? "[]", { status: reply.status ?? 200 });
  };
  return { calls, fetchImpl: fetchImpl as typeof fetch };
}

const REST_URL = "https://example.supabase.co";
const KEY = "service-role-key";

const tiers: RouterTier[] = [
  {
    name: "gemini/gemini-3.5-flash-lite",
    provider: "gemini",
    model: "gemini-3.5-flash-lite",
    tier: 1,
    client: { generate: () => Promise.reject(new Error("unused")) },
    capMs: 45_000,
  },
  {
    name: "groq/openai/gpt-oss-120b",
    provider: "groq",
    model: "openai/gpt-oss-120b",
    tier: 2,
    client: { generate: () => Promise.reject(new Error("unused")) },
    capMs: 30_000,
  },
];

describe("supabaseRest", () => {
  it("inserts with the service key and returns the representation", async () => {
    const { calls, fetchImpl } = fakeRest({
      "POST gen_runs": { body: '[{"id":"abc"}]' },
    });
    const rest = supabaseRest(REST_URL, KEY, fetchImpl);
    const rows = await rest.insert("gen_runs", { number: 70 });
    expect(rows).toEqual([{ id: "abc" }]);
    const call = calls[0];
    expect(call.url).toBe(REST_URL + "/rest/v1/gen_runs");
    const headers = call.init.headers as Record<string, string>;
    expect(headers.apikey).toBe(KEY);
    expect(headers.Authorization).toBe("Bearer " + KEY);
    expect(headers.Prefer).toBe("return=representation");
    expect(JSON.parse(String(call.init.body))).toEqual([{ number: 70 }]);
  });

  it("throws with the status and a piece of the body on an error", async () => {
    const { fetchImpl } = fakeRest({
      "POST gen_runs": { status: 401, body: "bad key " + "x".repeat(400) },
    });
    const rest = supabaseRest(REST_URL, KEY, fetchImpl);
    await expect(rest.insert("gen_runs", {})).rejects.toThrow(
      "gen_runs answered HTTP 401: bad key",
    );
  });

  it("upserts with merge-duplicates", async () => {
    const { calls, fetchImpl } = fakeRest();
    const rest = supabaseRest(REST_URL, KEY, fetchImpl);
    await rest.upsert("provider_state", { provider: "groq" });
    expect((calls[0].init.headers as Record<string, string>).Prefer).toBe(
      "return=minimal,resolution=merge-duplicates",
    );
  });
});

describe("callRow", () => {
  it("maps a CallRecord to gen_calls columns and caps raw at 30 KB", () => {
    const row = callRow("run-1", {
      tier: tiers[0],
      stage: "draft",
      attempt: 2,
      promptHash: "hash",
      promptTokens: 100,
      completionTokens: 50,
      latencyMs: 812.6,
      finishReason: "stop",
      resolvedModel: "gemini-3.5-flash-lite-001",
      raw: "y".repeat(40 * 1024),
    });
    expect(row).toMatchObject({
      run_id: "run-1",
      provider: "gemini",
      model: "gemini-3.5-flash-lite",
      tier: 1,
      stage: "draft",
      attempt: 2,
      prompt_hash: "hash",
      prompt_tokens: 100,
      completion_tokens: 50,
      latency_ms: 813,
      finish_reason: "stop",
      resolved_model: "gemini-3.5-flash-lite-001",
    });
    expect(String(row.raw).length).toBe(30 * 1024);
    expect(row).not.toHaveProperty("error_class");
  });

  it("caps an error text and leaves absent fields out", () => {
    const row = callRow("run-1", {
      tier: tiers[1],
      latencyMs: 20,
      errorClass: "RATE_MINUTE",
      errorText: "z".repeat(2000),
    });
    expect(row.error_class).toBe("RATE_MINUTE");
    expect(String(row.error_text).length).toBe(1000);
    expect(row).not.toHaveProperty("raw");
    expect(row).not.toHaveProperty("stage");
  });
});

describe("supabaseTelemetry", () => {
  it("writes a run, a call and a gate, and closes the run", async () => {
    const { calls, fetchImpl } = fakeRest({
      "POST gen_runs": { body: '[{"id":"run-9"}]' },
    });
    const telemetry = supabaseTelemetry(supabaseRest(REST_URL, KEY, fetchImpl));

    const id = await telemetry.startRun({ number: 70, mode: "new", callBudget: 6, factsHash: "f" });
    expect(id).toBe("run-9");
    expect(JSON.parse(String(calls[0].init.body))[0]).toMatchObject({
      number: 70,
      mode: "new",
      call_budget: 6,
      facts_hash: "f",
    });

    await telemetry.recordCall(id, { tier: tiers[0], latencyMs: 5, raw: "ok" });
    expect(JSON.parse(String(calls[1].init.body))[0]).toMatchObject({
      run_id: "run-9",
      provider: "gemini",
      raw: "ok",
    });

    await telemetry.recordGate(id, { checkId: "A1", ok: true, ms: 12 });
    expect(JSON.parse(String(calls[2].init.body))[0]).toEqual({
      run_id: "run-9",
      check_id: "A1",
      ok: true,
      skipped: false,
      ms: 12,
    });

    await telemetry.finishRun(id, "verified", 3);
    const last = calls[3];
    expect(last.init.method).toBe("PATCH");
    expect(last.url).toContain("gen_runs?id=eq.run-9");
    expect(JSON.parse(String(last.init.body))).toMatchObject({
      status: "verified",
      calls_used: 3,
    });
    expect(telemetry.errors).toEqual([]);
  });

  it("swallows a REST failure into errors so a run never throws", async () => {
    const { fetchImpl } = fakeRest({
      "POST gen_runs": { status: 500, body: "down" },
    });
    const telemetry = supabaseTelemetry(supabaseRest(REST_URL, KEY, fetchImpl));
    const id = await telemetry.startRun({ number: 70, mode: "new", callBudget: 6 });
    expect(id).toBe("");
    expect(telemetry.errors).toHaveLength(1);
    expect(telemetry.errors[0]).toContain("startRun");
  });
});

describe("memoryTelemetry", () => {
  it("remembers runs, calls and gates without a fetch", async () => {
    const telemetry = memoryTelemetry();
    const id = await telemetry.startRun({ number: 1, mode: "add-approach", callBudget: 6 });
    await telemetry.recordCall(id, { tier: tiers[0], latencyMs: 3 });
    await telemetry.recordGate(id, { checkId: "B2", ok: false, skipped: true });
    await telemetry.finishRun(id, "failed", 1);
    expect(telemetry.runs.get(id)).toMatchObject({ status: "failed", callsUsed: 1 });
    expect(telemetry.calls).toHaveLength(1);
    expect(telemetry.gates[0]).toMatchObject({ check_id: "B2", ok: false, skipped: true });
  });
});

describe("supabaseStates", () => {
  it("reads the stored rows up front, keyed by tier name", async () => {
    const { fetchImpl } = fakeRest({
      "GET provider_state?select=provider,model,state,until,last_error": {
        body: JSON.stringify([
          {
            provider: "groq",
            model: "openai/gpt-oss-120b",
            state: "cooling",
            until: "2026-12-05T13:00:00Z",
            last_error: "429",
          },
        ]),
      },
    });
    const states = await supabaseStates(supabaseRest(REST_URL, KEY, fetchImpl), tiers);
    expect(states.get("groq/openai/gpt-oss-120b")).toEqual({
      state: "cooling",
      until: Date.parse("2026-12-05T13:00:00Z"),
      lastError: "429",
    });
    expect(states.get("gemini/gemini-3.5-flash-lite")).toBeUndefined();
  });

  it("upserts on set and keeps the in-memory copy even when the write fails", async () => {
    const { calls, fetchImpl } = fakeRest({
      "POST provider_state": { status: 500, body: "down" },
    });
    const states = await supabaseStates(supabaseRest(REST_URL, KEY, fetchImpl), tiers);
    states.set("groq/openai/gpt-oss-120b", { state: "exhausted", until: 1000, lastError: "day" });
    expect(states.get("groq/openai/gpt-oss-120b")).toMatchObject({ state: "exhausted" });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const write = calls.find((call) => call.init.method === "POST");
    expect(write?.url).toContain("provider_state");
    expect(JSON.parse(String(write?.init.body))[0]).toMatchObject({
      provider: "groq",
      model: "openai/gpt-oss-120b",
      state: "exhausted",
      until: new Date(1000).toISOString(),
      last_error: "day",
    });
    // The failed upsert must not reject: this line being reached at all is the proof.
  });
});

describe("loadLedger", () => {
  it("seeds the ledger with this UTC day's tokens per tier, newest knowledge only", async () => {
    const now = Date.parse("2026-12-05T12:00:00Z");
    const dayStart = utcDayStart(now);
    const rows = [
      // Yesterday's spend is outside the window the query asks for; a correct
      // server never returns it, but a late row must still be ignored by nobody
      // here: the ledger is seeded with exactly what the query returned.
      {
        provider: "gemini",
        model: "gemini-3.5-flash-lite",
        prompt_tokens: 100,
        completion_tokens: 40,
        created_at: new Date(dayStart + 1000).toISOString(),
      },
      {
        provider: "groq",
        model: "openai/gpt-oss-120b",
        prompt_tokens: 10,
        completion_tokens: 5,
        created_at: new Date(dayStart + 2000).toISOString(),
      },
      {
        provider: "groq",
        model: "openai/gpt-oss-120b",
        prompt_tokens: null,
        completion_tokens: null,
        created_at: new Date(dayStart + 3000).toISOString(),
      },
      {
        provider: "other",
        model: "unknown",
        prompt_tokens: 9,
        completion_tokens: 9,
        created_at: new Date(dayStart + 4000).toISOString(),
      },
    ];
    const { calls, fetchImpl } = fakeRest({
      ["GET gen_calls?select=provider,model,prompt_tokens,completion_tokens,created_at&created_at=gte." +
      new Date(dayStart).toISOString() +
      "&order=created_at.asc"]: { body: JSON.stringify(rows) },
    });
    const ledger = await loadLedger(supabaseRest(REST_URL, KEY, fetchImpl), tiers, now);
    expect(calls[0].url).toContain("created_at=gte." + new Date(dayStart).toISOString());
    expect(ledger.entries("gemini/gemini-3.5-flash-lite", 0)).toEqual([
      { at: dayStart + 1000, tokens: 140 },
    ]);
    expect(ledger.entries("groq/openai/gpt-oss-120b", 0)).toEqual([
      { at: dayStart + 2000, tokens: 15 },
    ]);
  });
});
