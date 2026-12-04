/**
 * 1. Two Sum - one approach, so no chip row.
 *
 * The fourth shape: the array is the canvas and the map is the panel under it.
 * The map is the thing being taught, so it gets its own panel rather than sharing
 * one with the scalars.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { INPUT_NUMBERS, INPUT_TARGET, parseNumbers, parseTarget, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";
import { approach as bruteForcePairs } from "./brute-force-pairs";
import { approach as bruteForcePairs2 } from "./brute-force-pairs";

export function buildPlan(nums: number[] = INPUT_NUMBERS, target: number = INPUT_TARGET): Plan {
  const input = "[" + nums.join(", ") + "], target = " + String(target);
  const { trace } = runProgram({
    title: "1. Two Sum",
    input,
    source: SOURCE,
    entry: ENTRY,
    args: [nums.slice(), target],
    watch: WATCH,
    notes: NOTES,
    format: (value) => "[" + (value as number[]).join(", ") + "]",
  });

  return toPlan(trace, {
    id: "two-sum-1",
    views: VIEWS,
    layout: LAYOUT,
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "hash-map",
  label: "one pass with a map",
  summary:
    "Remembers each value and where it came from, so the partner is one lookup: O(n) time, O(n) space.",
  build: (values) =>
    buildPlan(parseNumbers(values.numbers ?? ""), parseTarget(values.target ?? "")),
  setup: (values) => ({
    args: [parseNumbers(values.numbers ?? ""), parseTarget(values.target ?? "")],
    format: (value) => "[" + (value as number[]).join(", ") + "]",
  }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "two-sum-1",
  label: "1 · Two Sum",
  fields: [
    {
      name: "numbers",
      label: "numbers",
      hint: "int[]",
      value: INPUT_NUMBERS.join(", "),
      placeholder: "2, 7, 11, 15",
      wide: true,
    },
    { name: "target", label: "target", hint: "int", value: String(INPUT_TARGET), placeholder: "9" },
  ],
  approaches: [approach, bruteForcePairs, bruteForcePairs2],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
  noAnswer: (result) => /^\[\s*\]$/.test(result),
};
