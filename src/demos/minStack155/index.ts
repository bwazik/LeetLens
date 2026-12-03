/**
 * 155. Min Stack - one approach, so no chip row.
 *
 * No new view: two stacks and a scalar. The second stack is the answer to the
 * whole problem, so it is drawn, not described.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_OPS, parseOps, randomValues } from "./input";
import { VIEWS, LAYOUT } from "./views";
import { checkReference } from "./reference";
import { examples } from "./examples";
import { provenance } from "./provenance";
import { formatList as format } from "../../lib/format";

export function buildPlan(opsText: string = INPUT_OPS): Plan {
  const ops = parseOps(opsText);

  const { trace } = runProgram({
    title: "155. Min Stack",
    input: ops.join(", "),
    source: SOURCE,
    entry: ENTRY,
    args: [ops],
    watch: WATCH,
    notes: NOTES,
    format,
  });

  return toPlan(trace, {
    id: "min-stack-155",
    views: VIEWS,
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "second-stack",
  label: "a second stack",
  summary:
    "Every push writes the smallest value so far onto a second stack, so min() is one read and a pop takes both tops off together: O(1) for everything.",
  build: (values) => buildPlan(values.ops ?? ""),
  setup: (values) => ({ args: [parseOps(values.ops ?? "")], format }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "min-stack-155",
  label: "155 · Min Stack",
  fields: [
    {
      name: "ops",
      label: "calls",
      hint: "push 5, pop, min",
      value: INPUT_OPS,
      placeholder: "push 5, min, pop",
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
