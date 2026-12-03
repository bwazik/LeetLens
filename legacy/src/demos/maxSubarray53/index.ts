/**
 * 53. Maximum Subarray - one approach, so no chip row.
 *
 * No new view: the array, with the segment being solved in tone and the run that
 * crosses the middle in the accent. The split is visible because the two halves
 * are drawn in different tones.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_TEXT, parseNums, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT, LEGEND } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";
import { formatText as format } from "../../lib/format";

export function buildPlan(numsText: string = INPUT_TEXT): Plan {
  const nums = parseNums(numsText);

  const { trace } = runProgram({
    title: "53. Maximum Subarray",
    input: nums.join(", "),
    source: SOURCE,
    entry: ENTRY,
    args: [nums],
    watch: WATCH,
    notes: NOTES,
    format,
  });

  return toPlan(trace, {
    id: "max-subarray-53",
    views: VIEWS,
    layout: LAYOUT,
    legend: LEGEND,
    legendLabel: "cells",
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "halves",
  label: "split, solve, cross",
  summary:
    "Split the array in half, solve both halves, and add up the best run that crosses the middle: O(n log n), and the crossing run is the part people miss.",
  build: (values) => buildPlan(values.nums ?? ""),
  setup: (values) => ({ args: [parseNums(values.nums ?? "")], format }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "max-subarray-53",
  label: "53 · Maximum Subarray",
  fields: [
    {
      name: "nums",
      label: "nums",
      hint: "any numbers",
      value: INPUT_TEXT,
      placeholder: "-2, 1, -3, 4, -1, 2",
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
