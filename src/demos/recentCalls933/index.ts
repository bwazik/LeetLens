/**
 * 933. Number of Recent Calls - one approach, so no chip row.
 *
 * The first problem where the queue is the answer rather than the tool: pings
 * join at the back, old ones leave at the front, and the count is what is left.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_PINGS, parsePings, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";

export function buildPlan(pings: number[] = INPUT_PINGS): Plan {
  const input = pings.join(", ");
  const { trace } = runProgram({
    title: "933. Number of Recent Calls",
    input,
    source: SOURCE,
    entry: ENTRY,
    args: [pings.slice()],
    watch: WATCH,
    notes: NOTES,
    format: (value) => "[" + (value as number[]).join(", ") + "]",
  });

  return toPlan(trace, {
    id: "number-of-recent-calls-933",
    views: VIEWS,
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "queue",
  label: "a queue of the window",
  summary:
    "Keeps the pings still inside the window in a queue, so each one joins once and leaves once: O(1) per ping.",
  build: (values) => buildPlan(parsePings(values.pings ?? "")),
  setup: (values) => ({
    args: [parsePings(values.pings ?? "")],
    format: (value) => "[" + (value as number[]).join(", ") + "]",
  }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "number-of-recent-calls-933",
  label: "933 · Number of Recent Calls",
  fields: [
    {
      name: "pings",
      label: "pings",
      hint: "int[]",
      value: INPUT_PINGS.join(", "),
      placeholder: "1, 100, 3002",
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
