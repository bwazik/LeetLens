import { describe, expect, it } from "vitest";
import {
  DEFAULT_LIMITS,
  estimateTokens,
  fits,
  memoryLedger,
  nextUtcReset,
  utcDayStart,
} from "./pacing";

const NOON = Date.parse("2026-12-05T12:00:00Z");
const groq = DEFAULT_LIMITS.groq;

describe("token pacing", () => {
  it("an unknown limit never blocks", () => {
    expect(fits(undefined, memoryLedger(), "opencode/x", 1_000_000, NOON)).toEqual({ ok: true });
  });

  it("a call bigger than the minute limit can never fit", () => {
    expect(fits(groq, memoryLedger(), "g", 9_000, NOON)).toEqual({ ok: false, reason: "too-big" });
  });

  it("skips a tier whose last 60 seconds leave no room, and says when it will", () => {
    const ledger = memoryLedger([{ tier: "g", at: NOON - 20_000, tokens: 6_000 }]);
    const result = fits(groq, ledger, "g", 3_000, NOON);
    expect(result).toEqual({ ok: false, reason: "tpm", waitMs: 40_000 });
  });

  it("lets the call through once the old tokens are older than a minute", () => {
    const ledger = memoryLedger([{ tier: "g", at: NOON - 61_000, tokens: 7_500 }]);
    expect(fits(groq, ledger, "g", 3_000, NOON)).toEqual({ ok: true });
  });

  it("counts only this tier", () => {
    const ledger = memoryLedger([{ tier: "other", at: NOON - 5_000, tokens: 7_900 }]);
    expect(fits(groq, ledger, "g", 3_000, NOON)).toEqual({ ok: true });
  });

  it("skips a tier whose day total would pass the daily limit, until the next UTC midnight", () => {
    const ledger = memoryLedger([
      { tier: "g", at: NOON - 3_600_000, tokens: 150_000 },
      { tier: "g", at: NOON - 7_200_000, tokens: 48_000 },
    ]);
    const result = fits(groq, ledger, "g", 3_000, NOON);
    expect(result).toEqual({
      ok: false,
      reason: "tpd",
      resetAt: Date.parse("2026-12-06T00:00:00Z"),
    });
  });

  it("does not count yesterday's tokens against today", () => {
    const ledger = memoryLedger([
      { tier: "g", at: Date.parse("2026-12-04T23:59:00Z"), tokens: 199_000 },
    ]);
    expect(fits(groq, ledger, "g", 3_000, NOON)).toEqual({ ok: true });
  });

  it("works out the UTC day edges and a call's cost", () => {
    expect(utcDayStart(NOON)).toBe(Date.parse("2026-12-05T00:00:00Z"));
    expect(nextUtcReset(NOON)).toBe(Date.parse("2026-12-06T00:00:00Z"));
    expect(estimateTokens(7_000, 3_000)).toBe(5_000);
  });
});
