/**
 * 912. Sort an Array - one approach, so no chip row.
 *
 * No new view: two arrays, which is what a merge actually is. The canvas holds
 * the array being sorted with the two runs picked out by tone, and the scratch
 * array below it is where the merged run appears before it is copied back.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_NUMS, parseNums, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT, LEGEND } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";
import { formatText as format } from "../../lib/format";

export function buildPlan(numsText: string = INPUT_NUMS): Plan {
  const nums = parseNums(numsText);

  const { trace } = runProgram({
    title: "912. Sort an Array",
    input: nums.join(", "),
    source: SOURCE,
    entry: ENTRY,
    args: [nums],
    watch: WATCH,
    notes: NOTES,
    format,
  });

  return toPlan(trace, {
    id: "sort-array-912",
    views: VIEWS,
    layout: LAYOUT,
    legend: LEGEND,
    legendLabel: "cells",
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "merge",
  label: "merge sort, bottom up",
  summary:
    "Merge neighbouring runs in pairs, doubling the run length each round: O(n log n) time, O(n) extra space, and no recursion.",
  build: (values) => buildPlan(values.nums ?? ""),
  setup: (values) => ({ args: [parseNums(values.nums ?? "")], format }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "sort-array-912",
  label: "912 · Sort an Array",
  fields: [
    {
      name: "nums",
      label: "nums",
      hint: "any order",
      value: INPUT_NUMS,
      placeholder: "5, 2, 3, 1, 4, 6",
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
