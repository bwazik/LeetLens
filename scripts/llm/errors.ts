/**
 * The error classes of the router (plan section 8.1), one word per failure so the
 * router, the telemetry rows and the panel all say the same thing.
 *
 * RATE_MINUTE  a per-minute limit: cool the tier for Retry-After and fail over.
 * RATE_DAY     a daily limit or spent credit: the tier is out until its reset.
 * OUTAGE       5xx, timeout, network, empty body: retry once, then open a circuit.
 * AUTH         401 or 403: disable the tier for the run.
 * TRUNCATED    the reply hit the token cap (finish reason "length"). Set by the caller.
 * BAD_OUTPUT   a reply that is not usable (not JSON, schema error). Set by the caller.
 */
import { LlmRateLimitError, LlmServiceError, type LlmResult } from "./types";

export const ERROR_CLASSES = [
  "RATE_MINUTE",
  "RATE_DAY",
  "OUTAGE",
  "AUTH",
  "TRUNCATED",
  "BAD_OUTPUT",
] as const;
export type ErrorClass = (typeof ERROR_CLASSES)[number];

/** The class of a failed provider call. Anything that is not a known provider error is an outage. */
export function errorClass(error: unknown): ErrorClass {
  if (error instanceof LlmRateLimitError) return error.scope === "day" ? "RATE_DAY" : "RATE_MINUTE";
  if (error instanceof LlmServiceError && (error.status === 401 || error.status === 403))
    return "AUTH";
  return "OUTAGE";
}

/** A reply that came back fine but stopped at the cap is TRUNCATED; otherwise it has no class. */
export function replyClass(result: Pick<LlmResult, "finishReason">): ErrorClass | null {
  return result.finishReason === "length" ? "TRUNCATED" : null;
}

/** Does the failure spend one of the run's attempts? Only a bad or cut-off reply does (plan table 8.1). */
export function spendsAttempt(cls: ErrorClass): boolean {
  return cls === "TRUNCATED" || cls === "BAD_OUTPUT";
}
