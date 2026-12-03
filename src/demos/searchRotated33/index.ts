/**
 * 33. Search in Rotated Sorted Array - one approach, so no chip row.
 *
 * No new view: the array with pointers, a tone for the half that is still in
 * order and a tone for what has been discarded. The rotation is the reason the
 * picture earns its place - which half is sorted is a thing you can see.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_NUMS, INPUT_TARGET, parseNums, parseTarget, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT, LEGEND } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";
import { formatText as format } from "../../lib/format";

export function buildPlan(numsText: string = INPUT_NUMS, targetText: string = INPUT_TARGET): Plan {
  const nums = parseNums(numsText);
  const target = parseTarget(targetText);

  const { trace } = runProgram({
    title: "33. Search in Rotated Sorted Array",
    input: nums.join(", ") + "; target " + String(target),
    source: SOURCE,
    entry: ENTRY,
    args: [nums, target],
    watch: WATCH,
    notes: NOTES,
    format,
  });

  return toPlan(trace, {
    id: "search-rotated-33",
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
  label: "find the sorted half",
  summary:
    "Binary search, asking at each step which half is still in order, then keeping only the side the target can be on: O(log n).",
  build: (values) => buildPlan(values.nums ?? "", values.target ?? ""),
  setup: (values) => ({
    args: [parseNums(values.nums ?? ""), parseTarget(values.target ?? "")],
    format,
  }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "search-rotated-33",
  label: "33 · Search in Rotated Sorted Array",
  fields: [
    {
      name: "nums",
      label: "nums",
      hint: "rotated, distinct",
      value: INPUT_NUMS,
      placeholder: "4, 5, 6, 7, 0, 1, 2",
      wide: true,
    },
    {
      name: "target",
      label: "target",
      hint: "int",
      value: INPUT_TARGET,
      placeholder: "0",
    },
  ],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
