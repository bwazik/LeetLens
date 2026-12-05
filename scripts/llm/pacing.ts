/**
 * Pace by tokens, not requests (plan section 8.1). A tier's binding limit is its
 * tokens per minute and per day, so the router keeps a rolling 60-second sum and a
 * UTC-day sum per tier and skips a tier whose limit cannot fit the next call,
 * instead of paying for a request the provider will refuse.
 */

export interface TierLimits {
  /** Tokens per rolling minute. Undefined means no limit is known. */
  tpm?: number;
  /** Tokens per UTC day. Undefined means no limit is known. */
  tpd?: number;
}

/**
 * Free-tier limits from the plan's repo check of 4 Dec 2026, by provider. The Gemini
 * number is a third-party observation, the Groq numbers are from its docs, and
 * OpenCode's were not checked, so it has none and is never skipped for pace.
 */
export const DEFAULT_LIMITS: Record<string, TierLimits> = {
  gemini: { tpm: 250_000 },
  groq: { tpm: 8_000, tpd: 200_000 },
};

export interface LedgerEntry {
  at: number;
  tokens: number;
}

/** What the router has spent per tier. The in-memory one is for a run; telemetry can feed one from gen_calls. */
export interface Ledger {
  entries(tier: string, sinceMs: number): LedgerEntry[];
  add(tier: string, entry: LedgerEntry): void;
}

export function memoryLedger(seed: Array<{ tier: string } & LedgerEntry> = []): Ledger {
  const all = new Map<string, LedgerEntry[]>();
  const add = (tier: string, entry: LedgerEntry) => {
    const list = all.get(tier) ?? [];
    list.push(entry);
    all.set(tier, list);
  };
  for (const row of seed) add(row.tier, { at: row.at, tokens: row.tokens });
  return {
    add,
    entries: (tier, sinceMs) => (all.get(tier) ?? []).filter((entry) => entry.at >= sinceMs),
  };
}

/** Midnight UTC at or before `now`. */
export function utcDayStart(now: number): number {
  return now - (now % 86_400_000);
}

/** The next UTC midnight after `now`: when a daily limit resets. */
export function nextUtcReset(now: number): number {
  return utcDayStart(now) + 86_400_000;
}

/** What one call may cost: the prompt (about 3.5 characters a token) plus the whole reply cap. */
export function estimateTokens(promptChars: number, maxTokens: number): number {
  return Math.ceil(promptChars / 3.5) + maxTokens;
}

export type Fit =
  | { ok: true }
  | { ok: false; reason: "tpm"; waitMs: number }
  | { ok: false; reason: "tpd"; resetAt: number }
  | { ok: false; reason: "too-big" };

const MINUTE = 60_000;

/** Can a call of `estimate` tokens go to this tier now without passing its minute or day limit? */
export function fits(
  limits: TierLimits | undefined,
  ledger: Ledger,
  tier: string,
  estimate: number,
  now: number,
): Fit {
  if (!limits) return { ok: true };
  if (limits.tpm !== undefined && estimate > limits.tpm) return { ok: false, reason: "too-big" };
  if (limits.tpd !== undefined) {
    const day = ledger.entries(tier, utcDayStart(now)).reduce((sum, e) => sum + e.tokens, 0);
    if (day + estimate > limits.tpd)
      return { ok: false, reason: "tpd", resetAt: nextUtcReset(now) };
  }
  if (limits.tpm !== undefined) {
    const window = ledger.entries(tier, now - MINUTE).sort((a, b) => a.at - b.at);
    let used = window.reduce((sum, e) => sum + e.tokens, 0);
    if (used + estimate > limits.tpm) {
      // Walk the window oldest first until enough has aged out for the call to fit.
      for (const entry of window) {
        used -= entry.tokens;
        if (used + estimate <= limits.tpm)
          return { ok: false, reason: "tpm", waitMs: entry.at + MINUTE - now };
      }
      return { ok: false, reason: "tpm", waitMs: MINUTE };
    }
  }
  return { ok: true };
}
