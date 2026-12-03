/**
 * 217. Contains Duplicate - one approach, so no chip row.
 *
 * The fifth shape, and the first that draws a set: the array is the canvas and
 * the set is the panel under it, one column, header `member`.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_NUMBERS, parseNumbers, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";

export function buildPlan(nums: number[] = INPUT_NUMBERS): Plan {
  const input = "[" + nums.join(", ") + "]";
  const { trace } = runProgram({
    title: "217. Contains Duplicate",
    input,
    source: SOURCE,
    entry: ENTRY,
    args: [nums.slice()],
    watch: WATCH,
    notes: NOTES,
    format: (value) => String(value),
  });

  return toPlan(trace, {
    id: "contains-duplicate-217",
    views: VIEWS,
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "set",
  label: "one pass with a set",
  summary:
    "Puts every value in a set and stops at the first one already there: O(n) time, O(n) space.",
  build: (values) => buildPlan(parseNumbers(values.numbers ?? "")),
  setup: (values) => ({
    args: [parseNumbers(values.numbers ?? "")],
    format: (value) => String(value),
  }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "contains-duplicate-217",
  label: "217 · Contains Duplicate",
  fields: [
    {
      name: "numbers",
      label: "numbers",
      hint: "int[]",
      value: INPUT_NUMBERS.join(", "),
      placeholder: "1, 2, 3, 1",
      wide: true,
    },
  ],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
