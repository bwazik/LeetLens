/**
 * The one narrow interface the generator step talks to. Everything provider
 * specific (endpoints, reply shapes, error codes) stays behind it, so a new
 * provider is one adapter and nothing else changes.
 */
export interface LlmRequest {
  prompt: string;
  system?: string;
  maxTokens?: number;
  /** Ask for a JSON object where the provider supports it. The caller still validates. */
  json?: boolean;
  /** How long this one call may run before it is cut off. The router sets it from the run's deadline. */
  timeoutMs?: number;
  /** Tier names to try last: a re-draft after a failure asks for another tier than the one that just failed. The router honours it; the adapters ignore it. */
  avoidTiers?: string[];
  /** What the call is for, so telemetry rows can say. The adapters ignore it. */
  meta?: { stage?: string; attempt?: number; promptHash?: string };
}

export interface LlmResult {
  /** The answer as plain text: no reasoning parts, no wrapper. */
  text: string;
  provider: string;
  model: string;
  /** Token counts when the provider reports them. */
  usage?: { input: number; output: number };
  /** Why the provider stopped: "length" means the reply was cut off at the token cap. */
  finishReason?: "stop" | "length" | "other";
  /** The router tier that answered ("provider/model" as configured). Set by the router only. */
  tier?: string;
}

export interface LlmClient {
  generate(request: LlmRequest): Promise<LlmResult>;
}

/** Rate limit, quota or credit exhaustion: this tier is spent, try the next. */
export class LlmRateLimitError extends Error {
  constructor(
    message: string,
    readonly provider: string,
    readonly status: number,
    /** "day" when the provider names a daily limit or spent credit; otherwise a per-minute limit. */
    readonly scope: "minute" | "day" = "minute",
    /** How long the provider asked us to wait, from Retry-After, when it said. */
    readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "LlmRateLimitError";
  }
}

/** Anything else that went wrong with one call: bad key, 5xx, timeout, empty reply. */
export class LlmServiceError extends Error {
  constructor(
    message: string,
    readonly provider: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "LlmServiceError";
  }
}

/** Every tier failed. The message lists each one. */
export class LlmExhaustedError extends Error {
  constructor(readonly failures: string[]) {
    super("All LLM providers exhausted. " + failures.join("; "));
    this.name = "LlmExhaustedError";
  }
}

export type Fetch = (url: string, init: RequestInit) => Promise<Response>;
