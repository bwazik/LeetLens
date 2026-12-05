/**
 * The v2 router (plan section 8): one client over the tiers that knows why a call
 * failed and what to do about it. It replaces `chain()` only when ROUTER=v2.
 *
 *   RATE_MINUTE  wait Retry-After when it is under 20 s and no other tier can answer;
 *                otherwise cool the tier for that long and fail over.
 *   RATE_DAY     the tier is out until the next UTC midnight; fail over now.
 *   OUTAGE       retry the same tier once after 1-2 s; a second failure opens a
 *                5-minute circuit and fails over.
 *   AUTH         the tier is disabled for the run; fail over.
 *
 * Before a call it checks the token pace (a tier that cannot fit the call is skipped
 * without sending anything) and the run's deadline and call budget. A call gets
 * min(tier cap, time left - 5 s) as its timeout.
 */
import { errorClass, replyClass, type ErrorClass } from "./errors";
import { MODE_TOKENS } from "./modes";
import {
  estimateTokens,
  fits,
  memoryLedger,
  nextUtcReset,
  type Ledger,
  type TierLimits,
} from "./pacing";
import {
  LlmExhaustedError,
  LlmRateLimitError,
  type LlmClient,
  type LlmRequest,
  type LlmResult,
} from "./types";

export interface RouterTier {
  /** Shown in failure lists, e.g. "groq/openai/gpt-oss-120b". */
  name: string;
  provider: string;
  /** The configured model name. The reply's own model name is recorded separately. */
  model: string;
  /** 1 is the first tier tried. */
  tier: number;
  client: LlmClient;
  limits?: TierLimits;
  /** The longest one call may run on this tier. */
  capMs: number;
}

export type TierStateName = "ok" | "cooling" | "exhausted" | "disabled";
export interface TierState {
  state: TierStateName;
  /** Epoch ms when a cooling or exhausted tier is usable again. */
  until?: number;
  lastError?: string;
}

/** Where tier health lives. A run keeps it in memory; telemetry can persist it between runs. */
export interface StateStore {
  get(key: string): TierState | undefined;
  set(key: string, state: TierState): void;
}

export function memoryStates(): StateStore {
  const all = new Map<string, TierState>();
  return { get: (key) => all.get(key), set: (key, state) => void all.set(key, state) };
}

/** One provider request, as the telemetry rows want it. */
export interface CallRecord {
  tier: RouterTier;
  stage?: string;
  attempt?: number;
  promptHash?: string;
  promptTokens?: number;
  completionTokens?: number;
  latencyMs: number;
  finishReason?: string;
  resolvedModel?: string;
  errorClass?: ErrorClass;
  errorText?: string;
  raw?: string;
}

export interface RouterOptions {
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  /** 0..1, for the 1-2 s retry pause. */
  jitter?: () => number;
  ledger?: Ledger;
  states?: StateStore;
  /** Epoch ms after which no call is started. The last 5 s are kept back for the work after it. */
  deadlineAt?: number;
  /** How many provider requests this run may send. */
  callBudget?: number;
  onCall?: (record: CallRecord) => void;
}

export class RouterStopped extends Error {
  constructor(
    readonly reason: "deadline" | "budget",
    message: string,
  ) {
    super(message);
    this.name = "RouterStopped";
  }
}

const SPARE_MS = 5_000;
const WAIT_LIMIT_MS = 20_000;
const CIRCUIT_MS = 5 * 60_000;
const DEFAULT_COOL_MS = 60_000;

export function router(tiers: RouterTier[], options: RouterOptions = {}): LlmClient {
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const jitter = options.jitter ?? Math.random;
  const ledger = options.ledger ?? memoryLedger();
  const states = options.states ?? memoryStates();
  let sent = 0;

  /** The tier's state now, with an expired cooling or exhausted state read as ok. */
  const stateOf = (tier: RouterTier): TierState => {
    const state = states.get(tier.name) ?? { state: "ok" as const };
    if ((state.state === "cooling" || state.state === "exhausted") && (state.until ?? 0) <= now())
      return { state: "ok" };
    return state;
  };
  const setState = (tier: RouterTier, state: TierState) => states.set(tier.name, state);

  return {
    async generate(request: LlmRequest): Promise<LlmResult> {
      if (tiers.length === 0) throw new LlmExhaustedError(["no provider is configured"]);
      const failures: string[] = [];
      const promptChars = request.prompt.length + (request.system?.length ?? 0);
      const estimate = estimateTokens(promptChars, request.maxTokens ?? MODE_TOKENS.draft);
      let waitedOnce = false;

      for (;;) {
        // The tiers that could answer right now, in order.
        const usable = tiers.filter((tier) => {
          if (stateOf(tier).state !== "ok") return false;
          const fit = fits(tier.limits, ledger, tier.name, estimate, now());
          if (fit.ok) return true;
          if (fit.reason === "tpm")
            setState(tier, {
              state: "cooling",
              until: now() + fit.waitMs,
              lastError: "token pace",
            });
          else if (fit.reason === "tpd")
            setState(tier, {
              state: "exhausted",
              until: fit.resetAt,
              lastError: "daily token pace",
            });
          failures.push(tier.name + ": skipped, " + fit.reason + " limit would be passed");
          return false;
        });

        // A tier the caller asked to avoid is tried last, not never: better it than no answer.
        const avoid = new Set(request.avoidTiers ?? []);
        const ordered = [
          ...usable.filter((tier) => !avoid.has(tier.name)),
          ...usable.filter((tier) => avoid.has(tier.name)),
        ];
        for (const tier of ordered) {
          const result = await tryTier(tier, usable.length > 1);
          if (result) return result;
        }

        // Nothing answered. A short per-minute cool-down on any tier is worth waiting out once.
        const soonest = tiers
          .map((tier) => ({ tier, state: states.get(tier.name) }))
          .filter((entry) => entry.state?.state === "cooling" && (entry.state.until ?? 0) > now())
          .map((entry) => (entry.state?.until ?? 0) - now())
          .sort((a, b) => a - b)[0];
        if (
          !waitedOnce &&
          soonest !== undefined &&
          soonest <= WAIT_LIMIT_MS &&
          timeLeft() > soonest + SPARE_MS
        ) {
          waitedOnce = true;
          await sleep(soonest);
          continue;
        }
        throw new LlmExhaustedError(
          failures.length ? failures : ["every tier is cooling or disabled"],
        );
      }

      /** Time before the deadline that a call may use, or Infinity with no deadline. */
      function timeLeft(): number {
        return options.deadlineAt === undefined ? Infinity : options.deadlineAt - now();
      }

      async function tryTier(
        tier: RouterTier,
        otherTiersUsable: boolean,
      ): Promise<LlmResult | null> {
        let outageRetried = false;
        let rateWaited = false;
        for (;;) {
          if (options.callBudget !== undefined && sent >= options.callBudget)
            throw new RouterStopped(
              "budget",
              "the run's call budget is spent (" + String(options.callBudget) + ")",
            );
          const budgetMs = timeLeft() - SPARE_MS;
          if (budgetMs <= 0)
            throw new RouterStopped(
              "deadline",
              "the run's deadline is too close to start another call",
            );
          const timeoutMs = Math.min(tier.capMs, budgetMs);
          sent += 1;
          const started = now();
          try {
            const result = await tier.client.generate({ ...request, timeoutMs });
            const tokens = result.usage ? result.usage.input + result.usage.output : estimate;
            ledger.add(tier.name, { at: now(), tokens });
            const cls = replyClass(result);
            options.onCall?.({
              tier,
              ...meta(request),
              ...(result.usage
                ? { promptTokens: result.usage.input, completionTokens: result.usage.output }
                : {}),
              latencyMs: now() - started,
              ...(result.finishReason ? { finishReason: result.finishReason } : {}),
              resolvedModel: result.model,
              ...(cls ? { errorClass: cls } : {}),
              raw: result.text,
            });
            setState(tier, { state: "ok" });
            return { ...result, tier: tier.name };
          } catch (error) {
            const cls = errorClass(error);
            const text = String((error as Error).message);
            options.onCall?.({
              tier,
              ...meta(request),
              latencyMs: now() - started,
              errorClass: cls,
              errorText: text.slice(0, 500),
            });
            failures.push(tier.name + ": " + text.slice(0, 200));

            if (cls === "OUTAGE") {
              if (!outageRetried) {
                outageRetried = true;
                await sleep(1000 + Math.round(jitter() * 1000));
                continue;
              }
              setState(tier, {
                state: "cooling",
                until: now() + CIRCUIT_MS,
                lastError: text.slice(0, 200),
              });
              return null;
            }
            if (cls === "RATE_DAY") {
              setState(tier, {
                state: "exhausted",
                until: nextUtcReset(now()),
                lastError: text.slice(0, 200),
              });
              return null;
            }
            if (cls === "AUTH") {
              setState(tier, { state: "disabled", lastError: text.slice(0, 200) });
              return null;
            }
            // RATE_MINUTE
            const asked = error instanceof LlmRateLimitError ? error.retryAfterMs : undefined;
            const waitMs = asked ?? DEFAULT_COOL_MS;
            if (
              !otherTiersUsable &&
              !rateWaited &&
              waitMs < WAIT_LIMIT_MS &&
              timeLeft() > waitMs + SPARE_MS * 2
            ) {
              rateWaited = true;
              await sleep(waitMs);
              continue;
            }
            setState(tier, {
              state: "cooling",
              until: now() + waitMs,
              lastError: text.slice(0, 200),
            });
            return null;
          }
        }
      }
    },
  };
}

function meta(request: LlmRequest): Pick<CallRecord, "stage" | "attempt" | "promptHash"> {
  return {
    ...(request.meta?.stage ? { stage: request.meta.stage } : {}),
    ...(request.meta?.attempt !== undefined ? { attempt: request.meta.attempt } : {}),
    ...(request.meta?.promptHash ? { promptHash: request.meta.promptHash } : {}),
  };
}
