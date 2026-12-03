/**
 * 55. Jump Game - one approach, so no chip row.
 *
 * No new view: the array view with two pointers. The greedy is a single number
 * carried forward, so the picture is the reach pointer leaving the walk pointer
 * behind, and the cells past the reach staying cold.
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
    title: "55. Jump Game",
    input: "[" + nums.join(",") + "]",
    source: SOURCE,
    entry: ENTRY,
    args: [nums],
    watch: WATCH,
    notes: NOTES,
    format,
  });

  return toPlan(trace, {
    id: "jump-game-55",
    views: VIEWS,
    layout: LAYOUT,
    legend: LEGEND,
    legendLabel: "cells",
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "reach",
  label: "carry the reach",
  summary:
    "One pass, one number: the furthest index the walk can count on. A cell past it means the end is unreachable. O(n) time, O(1) space.",
  build: (values) => buildPlan(values.nums ?? ""),
  setup: (values) => ({ args: [parseNums(values.nums ?? "")], format }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "jump-game-55",
  label: "55 · Jump Game",
  fields: [
    {
      name: "nums",
      label: "nums",
      hint: "int[], jumps",
      value: INPUT_NUMS,
      placeholder: "2,3,1,1,4",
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
