import { describe, expect, it } from "vitest";
import { buildPlan, NOTES, SOURCE, WATCH } from "./two-pointers";

/** Built here, not at import: nothing measures a run until a test asks. */
const plan = buildPlan();

describe("167 trace shape", () => {
  it("shows exactly the source that ran, with only the marker lines removed", () => {
    const shown = SOURCE.split("\n").filter((line) => !/^\s*\/\/\s*@step\s+/.test(line));
    expect(plan.code).toEqual(shown);
    expect(plan.code.some((line) => line.includes("@step"))).toBe(false);
  });

  it("derives every beat line from the text, landing on the statement that ran", () => {
    const statementOf: Record<string, string> = {
      init: "let sum = 0;",
      compare: "if (sum < target) {",
      "move-l": "l = l + 1;",
      "move-r": "r = r - 1;",
      found: "if (sum === target) {",
      done: "if (sum === target) {",
      none: "while (l < r) {",
    };
    for (const step of plan.steps) {
      expect(plan.code[step.line - 1].trim(), step.marker).toBe(statementOf[step.marker]);
    }
  });

  it("computes the drawing-only values from the algorithm's own variables", () => {
    expect(WATCH.some((entry) => typeof entry !== "string")).toBe(true);
    const first = plan.steps[0];
    expect(first.vars.answer).toEqual({ t: "arr", id: expect.any(String), items: [] });
    // One array identity for the window across the whole run, so it animates.
    const ids = new Set(
      plan.steps.map((step) => (step.vars.window.t === "arr" ? step.vars.window.id : "")),
    );
    expect(ids.size).toBe(1);
  });

  it("keeps the notes byte-identical to the ones it replaced", () => {
    expect(NOTES.compare).toBe("sum = {a} + {b} = {sum}, {side} {target}.");
    const compare = plan.steps.filter((step) => step.marker === "compare");
    expect(compare[0].note).toBe("sum = 1 + 15 = 16, less than 19.");
    expect(compare[2].note).toBe("sum = 5 + 15 = 20, more than 19.");
  });

  it("draws the answer as soon as the sum matches, and nothing before", () => {
    const answerAt = (marker: string) =>
      plan.steps.find((candidate) => candidate.marker === marker)?.vars.answer;
    expect(answerAt("init")).toEqual({ t: "arr", id: expect.any(String), items: [] });
    expect(answerAt("compare")).toEqual({ t: "arr", id: expect.any(String), items: [] });
    expect(answerAt("found")).toEqual({
      t: "arr",
      id: expect.any(String),
      items: [
        { t: "num", v: 4 },
        { t: "num", v: 5 },
      ],
    });
  });

  it("still draws the no-pair case", () => {
    const none = buildPlan([1, 2, 3], 100);
    expect(none.result).toBe("[]");
    expect(none.steps.map((step) => step.marker)).toContain("none");
  });
});
