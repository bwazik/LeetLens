import { describe, expect, it } from "vitest";
import { buildPlan, SOURCE, WATCH } from "./stack";

/** Built here, not at import: nothing measures a run until a test asks. */
const plan = buildPlan();

describe("394 decode string plan", () => {
  it("computes the expected answer", () => {
    expect(plan.result).toBe("abcabccdcdcdef");
  });

  it("still works on the other LeetCode examples", () => {
    expect(buildPlan("3[a]2[bc]").result).toBe("aaabcbc");
    expect(buildPlan("3[a2[c]]").result).toBe("accaccacc");
    expect(buildPlan("abc").result).toBe("abc");
  });

  it("keeps the beats few and big: 5 to 16 steps", () => {
    expect(plan.steps.length).toBeGreaterThanOrEqual(5);
    expect(plan.steps.length).toBeLessThanOrEqual(16);
  });

  it("shows exactly the source that ran, with only the marker lines removed", () => {
    const shown = SOURCE.split("\n").filter((line) => !/^\s*\/\/\s*@step\s+/.test(line));
    expect(plan.code).toEqual(shown);
    expect(plan.code.some((line) => line.includes("@step"))).toBe(false);
    expect(plan.code.some((line) => line.includes("__hit"))).toBe(false);
  });
});
