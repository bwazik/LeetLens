import { describe, expect, it } from "vitest";
import { buildPlan, SOURCE } from "./brute-force";
import { buildPlan as buildPointers } from "./two-pointers";

/** Built here, not at import: nothing measures a run until a test asks. */
const plan = buildPlan();

describe("167 brute force", () => {
  it("computes the expected answer", () => {
    expect(plan.result).toBe("[4, 5]");
  });

  it("keeps the beats few and big: 5 to 16 steps", () => {
    expect(plan.steps.length).toBeGreaterThanOrEqual(5);
    expect(plan.steps.length).toBeLessThanOrEqual(16);
  });

  it("tries every pair in order, so it can land on a pair the pointers skip", () => {
    // Both answers are valid; the two approaches do not have to agree on which.
    expect(buildPlan([2, 2, 2, 3], 4).result).toBe("[1, 2]");
    expect(buildPointers([2, 2, 2, 3], 4).result).toBe("[1, 3]");
  });

  it("adds the two cells the pointers sit on at every comparison", () => {
    for (const step of plan.steps) {
      if (step.marker !== "compare" && step.marker !== "found") continue;
      const numbers = step.vars.numbers;
      const i = step.vars.i;
      const j = step.vars.j;
      const sum = step.vars.sum;
      expect(numbers.t).toBe("arr");
      expect(i.t).toBe("num");
      expect(j.t).toBe("num");
      expect(sum.t).toBe("num");
      if (numbers.t !== "arr" || i.t !== "num" || j.t !== "num" || sum.t !== "num") return;
      const a = numbers.items[i.v];
      const b = numbers.items[j.v];
      expect(a.t).toBe("num");
      expect(b.t).toBe("num");
      if (a.t !== "num" || b.t !== "num") return;
      expect(sum.v).toBe(a.v + b.v);
    }
  });

  it("never lets j reach back to i", () => {
    for (const step of plan.steps) {
      const i = step.vars.i;
      const j = step.vars.j;
      if (i.t !== "num" || j.t !== "num") continue;
      expect(j.v).toBeGreaterThan(i.v);
    }
  });

  it("shows a listing that mirrors the run, and no stack of its own", () => {
    expect(SOURCE).not.toMatch(/Stack|\.pop\(/);
    const display = plan.display;
    expect(display).toBeDefined();
    if (!display) return;
    const markers = display.code
      .map((line) => line.match(/@js:(\d+)/))
      .filter((match): match is RegExpMatchArray => match !== null)
      .map((match) => Number(match[1]));
    for (const step of plan.steps) expect(markers).toContain(step.line);
  });

  it("still draws the no-pair case", () => {
    const none = buildPlan([1, 2, 3], 100);
    expect(none.result).toBe("[]");
    expect(none.steps.map((step) => step.marker)).toContain("none");
  });
});
