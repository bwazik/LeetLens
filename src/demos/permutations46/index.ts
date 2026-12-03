/**
 * 46. Permutations - one approach, so no chip row.
 *
 * No new view: an array for the path and a map for what has been found. The
 * taking back is what the picture shows between beats - the last cell of the
 * path changes - so the walk can be one beat per arrangement.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { INPUT_TEXT, parseText, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT, LEGEND } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";

function format(value: unknown): string {
  const rows = value as number[][];
  return "[" + rows.map((row) => "[" + row.join(",") + "]").join(",") + "]";
}

export function buildPlan(numsText: string = INPUT_TEXT): Plan {
  const nums = parseText(numsText);

  const { trace } = runProgram({
    title: "46. Permutations",
    input: nums.join(", "),
    source: SOURCE,
    entry: ENTRY,
    args: [nums],
    watch: WATCH,
    notes: NOTES,
    format,
  });

  return toPlan(trace, {
    id: "permutations-46",
    views: VIEWS,
    layout: LAYOUT,
    legend: LEGEND,
    legendLabel: "cells",
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "backtrack",
  label: "choose, recurse, take back",
  summary:
    "Fill one slot at a time from the numbers no slot has taken, and take the last choice back when a slot has nothing left: O(n!) arrangements.",
  build: (values) => buildPlan(values.nums ?? ""),
  setup: (values) => ({ args: [parseText(values.nums ?? "")], format }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  // Every arrangement is chosen slot by slot and then taken back, so the walk is
  // long by nature: six arrangements of three numbers is 38 beats.
  beats: 40,
};

export const demo: DemoSpec = {
  id: "permutations-46",
  label: "46 · Permutations",
  fields: [
    {
      name: "nums",
      label: "nums",
      hint: "three, all different",
      value: INPUT_TEXT,
      placeholder: "1, 2, 3",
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
