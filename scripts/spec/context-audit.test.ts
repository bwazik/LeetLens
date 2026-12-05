import { describe, expect, it } from "vitest";
import { PROBLEMS } from "../../src/demos";
import { auditAll, auditApproach, freeWatchNames, scoreboard } from "./context-audit";

const rows = auditAll(PROBLEMS);
const row = (demo: string, approach: string) =>
  rows.find((r) => r.demo === demo && r.approach === approach)!;

describe("context audit", () => {
  it("covers every approach in the registry", () => {
    expect(rows.length).toBe(PROBLEMS.reduce((n, d) => n + d.approaches.length, 0));
  });
  it("finds the keys 739 and 394 pass, including the one only build supplies", () => {
    expect(row("daily-temperatures-739", "monotonic-stack")).toMatchObject({
      keys: ["tonesOf", "dayOf"],
      verdict: "converts",
    });
    expect(row("daily-temperatures-739", "brute-force-scan").verdict).toBe("converts");
    expect(row("decode-string-394", "stack")).toMatchObject({
      keys: ["chars", "tones"],
      verdict: "converts",
    });
    expect(row("decode-string-394", "count-build").verdict).toBe("converts");
  });
  it("leaves the ones with other keys legacy and names the uncovered keys", () => {
    expect(row("number-of-1-bits-191", "shift").verdict).toBe("legacy");
    expect(row("loud-and-rich-851", "memo").uncovered).toContain("people");
    expect(row("evaluate-reverse-polish-notation-150", "stack-scan")).toMatchObject({
      keys: ["tonesOf"],
      uncovered: ["tonesOf"],
    });
  });
  it("reports no context for the other four of the five", () => {
    for (const [d, a] of [
      ["container-with-most-water-two-pointers-11", "two-pointers"],
      ["sliding-window-maximum-239", "deque"],
      ["largest-rectangle-in-histogram-84", "monotonic-stack"],
      ["largest-rectangle-in-histogram-84", "expand-around-each-bar"],
    ] as const)
      expect(row(d, a).verdict).toBe("no context");
  });
  it("does not count the beat parameter as a context key", () => {
    const demo = PROBLEMS.find((p) => p.id === "two-sum-167")!;
    expect(freeWatchNames(demo.approaches[0])).not.toContain("beat");
    expect(auditApproach(demo, demo.approaches[0]).keys).toEqual([]);
  });
  it("prints a row per approach with a context and a total line", () => {
    const text = scoreboard(rows);
    expect(text).toContain("decode-string-394 / stack");
    expect(text).toMatch(
      /\d+ approaches: \d+ without a context, \d+ whose context the spec path covers, \d+ that stay legacy/,
    );
  });
});
