import { describe, expect, it } from "vitest";
import { classify, retryAfterMs } from "./providers";
import { errorClass, replyClass, spendsAttempt } from "./errors";
import { LlmServiceError } from "./types";

describe("the error classes", () => {
  it("a plain 429 is a per-minute limit and carries Retry-After", () => {
    const error = classify("groq", 429, "Rate limit reached for requests per minute", "7");
    expect(errorClass(error)).toBe("RATE_MINUTE");
    expect((error as { retryAfterMs?: number }).retryAfterMs).toBe(7000);
  });

  it("a limit that names tokens per day is a daily limit", () => {
    expect(
      errorClass(classify("groq", 429, "Rate limit reached: tokens per day (TPD) 200000")),
    ).toBe("RATE_DAY");
    expect(
      errorClass(classify("gemini", 429, "GenerateRequestsPerDayPerProjectPerModel exceeded")),
    ).toBe("RATE_DAY");
  });

  it("a per-minute token limit stays per-minute even though it says tokens", () => {
    expect(errorClass(classify("groq", 429, "Rate limit reached: tokens per minute (TPM)"))).toBe(
      "RATE_MINUTE",
    );
  });

  it("spent credit is a daily-scope failure, not a retry", () => {
    expect(errorClass(classify("opencode", 402, "insufficient balance"))).toBe("RATE_DAY");
  });

  it("401 and 403 are AUTH; other statuses and unknown errors are OUTAGE", () => {
    expect(errorClass(classify("gemini", 401, "bad key"))).toBe("AUTH");
    expect(errorClass(classify("gemini", 403, "forbidden"))).toBe("AUTH");
    expect(errorClass(classify("gemini", 503, "overloaded"))).toBe("OUTAGE");
    expect(errorClass(new LlmServiceError("empty", "x", 502))).toBe("OUTAGE");
    expect(errorClass(new Error("socket hang up"))).toBe("OUTAGE");
  });

  it("a 403 that names a quota is still a rate failure, as before", () => {
    expect(errorClass(classify("gemini", 403, '{"status":"RESOURCE_EXHAUSTED"}'))).toBe(
      "RATE_MINUTE",
    );
  });

  it("reads Retry-After as seconds or as a date, and ignores junk", () => {
    expect(retryAfterMs("2.5")).toBe(2500);
    expect(retryAfterMs("Wed, 01 Jan 2031 00:00:10 GMT", Date.parse("2031-01-01T00:00:00Z"))).toBe(
      10_000,
    );
    expect(retryAfterMs("soon")).toBeUndefined();
    expect(retryAfterMs(null)).toBeUndefined();
  });

  it("a reply cut at the cap is TRUNCATED, and only bad or cut replies spend an attempt", () => {
    expect(replyClass({ finishReason: "length" })).toBe("TRUNCATED");
    expect(replyClass({ finishReason: "stop" })).toBeNull();
    expect(spendsAttempt("TRUNCATED")).toBe(true);
    expect(spendsAttempt("BAD_OUTPUT")).toBe(true);
    for (const cls of ["RATE_MINUTE", "RATE_DAY", "OUTAGE", "AUTH"] as const)
      expect(spendsAttempt(cls)).toBe(false);
  });
});
