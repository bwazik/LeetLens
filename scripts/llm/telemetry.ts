/**
 * Where the telemetry tables are written from (plan section 9). The generator
 * talks to PostgREST with the service-role key through this one module; nothing
 * else in the repo writes gen_runs, gen_calls, gate_runs or provider_state.
 *
 * Telemetry must never stop a run: every method catches a REST failure, keeps it
 * in `errors`, and resolves anyway. The in-memory sink is for tests and for runs
 * where Supabase is not configured.
 */
import { memoryLedger, utcDayStart, type Ledger } from "./pacing";
import type { CallRecord, RouterTier, StateStore, TierState } from "./router";
import type { Fetch } from "./types";

/** A raw reply is kept at most this long, per the plan (30 KB). */
const RAW_CAP = 30 * 1024;

export type RunStatus = "running" | "verified" | "published" | "failed" | "needs-owner";

export interface NewRun {
  number: number;
  mode: "new" | "add-approach";
  callBudget: number;
  factsHash?: string;
  specHash?: string;
  compilerVersion?: string;
}

export interface GateRow {
  attempt?: number;
  checkId: string;
  ok: boolean;
  skipped?: boolean;
  signature?: string;
  message?: string;
  ms?: number;
}

export interface Telemetry {
  /** Insert the gen_runs row for a starting run and return its id. */
  startRun(run: NewRun): Promise<string>;
  /** Close the run's row with its final status and spend. */
  finishRun(id: string, status: RunStatus, callsUsed: number): Promise<void>;
  /** Append one gen_calls row from a router CallRecord. */
  recordCall(runId: string, record: CallRecord): Promise<void>;
  /** Append one gate_runs row. */
  recordGate(runId: string, gate: GateRow): Promise<void>;
  /** REST failures the sink swallowed so the run could go on. */
  readonly errors: string[];
}

/** The small PostgREST surface the sink needs, so tests can drive it with a fake fetch. */
export interface Rest {
  insert(table: string, row: Record<string, unknown>): Promise<Record<string, unknown>[]>;
  patch(table: string, match: string, row: Record<string, unknown>): Promise<void>;
  upsert(table: string, row: Record<string, unknown>): Promise<void>;
  select(table: string, query: string): Promise<Record<string, unknown>[]>;
}

export function supabaseRest(url: string, key: string, fetchImpl?: Fetch): Rest {
  const call = fetchImpl ?? (fetch as unknown as Fetch);
  const base = url.replace(/\/+$/, "") + "/rest/v1/";
  async function request(
    path: string,
    init: { method?: string; body?: unknown; prefer?: string } = {},
  ): Promise<string> {
    const response = await call(base + path, {
      method: init.method ?? "GET",
      headers: {
        apikey: key,
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
        ...(init.prefer ? { Prefer: init.prefer } : {}),
      },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
    });
    const body = await response.text();
    if (response.status >= 300)
      throw new Error(
        path.split("?")[0] +
          " answered HTTP " +
          String(response.status) +
          ": " +
          body.slice(0, 300),
      );
    return body;
  }
  return {
    async insert(table, row) {
      const body = await request(table, {
        method: "POST",
        prefer: "return=representation",
        body: [row],
      });
      return JSON.parse(body || "[]") as Record<string, unknown>[];
    },
    async patch(table, match, row) {
      await request(table + "?" + match, { method: "PATCH", prefer: "return=minimal", body: row });
    },
    async upsert(table, row) {
      await request(table, {
        method: "POST",
        prefer: "return=minimal,resolution=merge-duplicates",
        body: [row],
      });
    },
    async select(table, query) {
      const body = await request(table + "?" + query);
      return JSON.parse(body || "[]") as Record<string, unknown>[];
    },
  };
}

/** A CallRecord as a gen_calls row. Unknown or missing fields stay absent, not null. */
export function callRow(runId: string, record: CallRecord): Record<string, unknown> {
  const row: Record<string, unknown> = {
    run_id: runId,
    provider: record.tier.provider,
    model: record.tier.model,
    tier: record.tier.tier,
    latency_ms: Math.round(record.latencyMs),
  };
  if (record.attempt !== undefined) row.attempt = record.attempt;
  if (record.stage !== undefined) row.stage = record.stage;
  if (record.promptHash !== undefined) row.prompt_hash = record.promptHash;
  if (record.promptTokens !== undefined) row.prompt_tokens = record.promptTokens;
  if (record.completionTokens !== undefined) row.completion_tokens = record.completionTokens;
  if (record.finishReason !== undefined) row.finish_reason = record.finishReason;
  if (record.resolvedModel !== undefined) row.resolved_model = record.resolvedModel;
  if (record.errorClass !== undefined) row.error_class = record.errorClass;
  if (record.errorText !== undefined) row.error_text = record.errorText.slice(0, 1000);
  if (record.raw !== undefined) row.raw = record.raw.slice(0, RAW_CAP);
  return row;
}

/** A GateRow as a gate_runs row. Unknown or missing fields stay absent, not null. */
export function gateRow(runId: string, gate: GateRow): Record<string, unknown> {
  return {
    run_id: runId,
    check_id: gate.checkId,
    ok: gate.ok,
    skipped: gate.skipped ?? false,
    ...(gate.attempt !== undefined ? { attempt: gate.attempt } : {}),
    ...(gate.signature !== undefined ? { signature: gate.signature } : {}),
    ...(gate.message !== undefined ? { message: gate.message } : {}),
    ...(gate.ms !== undefined ? { ms: Math.round(gate.ms) } : {}),
  };
}

/** The sink that writes through PostgREST. Failures land in `errors`; a run never throws. */
export function supabaseTelemetry(rest: Rest): Telemetry {
  const errors: string[] = [];
  const guard = async (what: string, work: () => Promise<void>): Promise<void> => {
    try {
      await work();
    } catch (error) {
      errors.push(what + ": " + String((error as Error).message ?? error));
    }
  };
  return {
    errors,
    async startRun(run) {
      let id = "";
      await guard("startRun", async () => {
        const rows = await rest.insert("gen_runs", {
          number: run.number,
          mode: run.mode,
          call_budget: run.callBudget,
          ...(run.factsHash !== undefined ? { facts_hash: run.factsHash } : {}),
          ...(run.specHash !== undefined ? { spec_hash: run.specHash } : {}),
          ...(run.compilerVersion !== undefined ? { compiler_version: run.compilerVersion } : {}),
        });
        id = String(rows[0]?.id ?? "");
        if (id === "") throw new Error("gen_runs insert returned no id");
      });
      return id;
    },
    finishRun(id, status, callsUsed) {
      return guard("finishRun", async () => {
        await rest.patch("gen_runs", "id=eq." + id, {
          status,
          calls_used: callsUsed,
          finished_at: new Date().toISOString(),
        });
      });
    },
    recordCall(runId, record) {
      return guard("recordCall", async () => {
        await rest.insert("gen_calls", callRow(runId, record));
      });
    },
    recordGate(runId, gate) {
      return guard("recordGate", async () => {
        await rest.insert("gate_runs", gateRow(runId, gate));
      });
    },
  };
}

/** The sink for tests and for runs with no database configured. It only remembers. */
export function memoryTelemetry(): Telemetry & {
  runs: Map<string, Record<string, unknown>>;
  calls: Array<Record<string, unknown>>;
  gates: Array<Record<string, unknown>>;
} {
  const runs = new Map<string, Record<string, unknown>>();
  const calls: Array<Record<string, unknown>> = [];
  const gates: Array<Record<string, unknown>> = [];
  let next = 0;
  return {
    errors: [],
    runs,
    calls,
    gates,
    startRun(run) {
      next += 1;
      const id = "run-" + String(next);
      runs.set(id, { ...run, status: "running" as RunStatus });
      return Promise.resolve(id);
    },
    finishRun(id, status, callsUsed) {
      const row = runs.get(id);
      if (row) {
        row.status = status;
        row.callsUsed = callsUsed;
      }
      return Promise.resolve();
    },
    recordCall(runId, record) {
      calls.push(callRow(runId, record));
      return Promise.resolve();
    },
    recordGate(runId, gate) {
      gates.push(gateRow(runId, gate));
      return Promise.resolve();
    },
  };
}

interface StateRow {
  provider?: string;
  model?: string;
  state?: string;
  until?: string | null;
  last_error?: string | null;
}

function fromRow(row: StateRow): TierState {
  const state = (row.state ?? "ok") as TierState["state"];
  const until = row.until ? Date.parse(row.until) : undefined;
  return {
    state,
    ...(until !== undefined && !Number.isNaN(until) ? { until } : {}),
    ...(row.last_error ? { lastError: row.last_error } : {}),
  };
}

/**
 * The router's StateStore backed by provider_state: the rows are read once up
 * front, and every set is cached and upserted. A failed upsert is swallowed, so
 * the run keeps its in-memory view even when the database is unreachable.
 */
export async function supabaseStates(rest: Rest, tiers: RouterTier[]): Promise<StateStore> {
  const cache = new Map<string, TierState>();
  const rows = (await rest.select(
    "provider_state",
    "select=provider,model,state,until,last_error",
  )) as StateRow[];
  for (const row of rows) {
    const tier = tiers.find(
      (candidate) => candidate.provider === row.provider && candidate.model === row.model,
    );
    if (tier) cache.set(tier.name, fromRow(row));
  }
  return {
    get: (key) => cache.get(key),
    set: (key, state) => {
      cache.set(key, state);
      const tier = tiers.find((candidate) => candidate.name === key);
      if (!tier) return;
      rest
        .upsert("provider_state", {
          provider: tier.provider,
          model: tier.model,
          state: state.state,
          until: state.until !== undefined ? new Date(state.until).toISOString() : null,
          last_error: state.lastError ?? null,
          updated_at: new Date().toISOString(),
        })
        .catch(() => undefined);
    },
  };
}

/**
 * Seed the router's pacing Ledger from gen_calls: the tokens each tier spent
 * since the start of the current UTC day, keyed by the tier's router name.
 * Rows with no usage counted and rows from models not in the tiers are skipped.
 */
export async function loadLedger(
  rest: Rest,
  tiers: RouterTier[],
  now: number = Date.now(),
): Promise<Ledger> {
  const rows = await rest.select(
    "gen_calls",
    "select=provider,model,prompt_tokens,completion_tokens,created_at" +
      "&created_at=gte." +
      new Date(utcDayStart(now)).toISOString() +
      "&order=created_at.asc",
  );
  const seed: Array<{ tier: string; at: number; tokens: number }> = [];
  for (const row of rows) {
    const tier = tiers.find(
      (candidate) => candidate.provider === row.provider && candidate.model === row.model,
    );
    if (!tier) continue;
    const tokens = Number(row.prompt_tokens ?? 0) + Number(row.completion_tokens ?? 0);
    const at = Date.parse(String(row.created_at ?? ""));
    if (tokens > 0 && !Number.isNaN(at)) seed.push({ tier: tier.name, at, tokens });
  }
  return memoryLedger(seed);
}
