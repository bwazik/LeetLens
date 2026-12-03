import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PROBLEMS } from ".";
import { initialValues } from "../lib/demo";
import { TRACE_SCHEMA, type Step } from "../lib/trace";
import { parseTrace } from "../lib/schema";
import type { Plan } from "../lib/plan";

/**
 * The golden traces: every approach of every problem recorded once, stored, and
 * compared on every run. One file per approach, named `<problem id>.<approach id>`.
 *
 * They fail when the drawing would change - a beat moved, a note reworded, a
 * watched value that used to be undefined now has a value. That is the point:
 * the visualizer is the product, so a change to what it shows is a deliberate
 * commit, not a side effect.
 *
 * Regenerate on purpose, then read the diff:
 *   UPDATE_GOLDEN=1 npx vitest run src/demos/golden.test.ts
 *
 * `schema` is TRACE_SCHEMA. When the Step shape changes, bump TRACE_SCHEMA and
 * regenerate in the same commit, so an old fixture can never pass by accident.
 */

interface Golden {
  schema: number;
  demo: string;
  input: string;
  result: string;
  steps: Step[];
}

const CASES: Array<{ name: string; plan: Plan; file: string }> = PROBLEMS.flatMap((problem) =>
  problem.approaches.map((approach) => ({
    name: `${problem.id} · ${approach.id}`,
    plan: approach.build(initialValues(problem)),
    file: `./__golden__/${problem.id}.${approach.id}.trace.json`,
  })),
);

describe.each(CASES)("golden trace, $name", ({ plan, file }) => {
  const live: Golden = {
    schema: TRACE_SCHEMA,
    demo: plan.id,
    input: plan.input,
    result: plan.result,
    steps: plan.steps,
  };

  it("matches the stored trace step for step", () => {
    const path = new URL(file, import.meta.url);
    if (process.env.UPDATE_GOLDEN === "1") {
      writeFileSync(path, JSON.stringify(live, null, 2) + "\n");
      return;
    }
    const stored = JSON.parse(readFileSync(path, "utf8")) as Golden;
    // A stored fixture is data from a file, so its steps are checked against the
    // schema before they are allowed to be the thing a fresh run is compared to.
    const checked = parseTrace({
      code: [],
      meta: { title: stored.demo, input: stored.input, result: stored.result },
      steps: stored.steps,
    });
    stored.steps = checked.steps;

    expect(stored.schema).toBe(TRACE_SCHEMA);
    expect(stored.demo).toBe(live.demo);
    expect(stored.input).toBe(live.input);
    expect(stored.result).toBe(live.result);
    expect(live.steps).toHaveLength(stored.steps.length);
    live.steps.forEach((step, index) => {
      expect(step, `step ${String(index)} (${step.marker}) changed`).toEqual(stored.steps[index]);
    });
  });
});
