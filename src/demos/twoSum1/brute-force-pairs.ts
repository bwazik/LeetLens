/**
 * 1, approach brute-force-pairs: try every pair of indices with nested loops and
 * return the first pair whose values sum to the target.
 *
 * The array is the canvas and the walk's outer index sits in a scalar rail. The
 * beats sit on the moves a reader has to follow: start the scan, move the outer
 * index, reject a pair, accept a pair, or finish with no pair.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan, type PlanLayout, type ViewSpec } from "../../lib/plan";
import type { ApproachSpec, DemoSpec, StateEntry } from "../../lib/demo";
import { parseNumbers, parseTarget, INPUT_NUMBERS, INPUT_TARGET } from "./input";
import { checkReference } from "./reference";
import { examples } from "./examples";
import { provenance } from "./provenance";

export const SOURCE = `function twoSum(nums, target) {
  let currentI = 0;
  let currentJ = 0;
  let answer = [];
  // @step init
  for (let i = 0; i < nums.length; i = i + 1) {
    currentI = i;
    // @step outer
    for (let j = i + 1; j < nums.length; j = j + 1) {
      currentJ = j;
      if (nums[i] + nums[j] === target) {
        answer = [i, j];
        // @step found
        return answer;
      }
      // @step miss
    }
  }
  // @step none
  return [];
}`;

/** Function declared in SOURCE. */
export const ENTRY = "twoSum";

/** Captured at every beat: the row the array view draws, the outer and inner indices, and the answer row. */
export const WATCH: WatchEntry[] = ["nums", "currentI", "currentJ", "answer"];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  init: "Start the scan at index {currentI}: every later index is a candidate partner.",
  outer: "Fix index {currentI} and try each later index as its partner.",
  miss: "Cells {currentI} and {currentJ} do not sum to the target, so try the next partner.",
  found: "Cells {currentI} and {currentJ} sum to the target, so the answer row becomes {answer}.",
  none: "Every pair was tried and none sums to the target.",
};

/** The views this approach draws: the array with the outer index, the scalar rail, and the answer row. */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "nums",
    label: "nums",
    source: "nums",
    pointers: [{ name: "i", indexSource: "currentI" }],
  },
  { kind: "scalar", id: "currentI", label: "i", source: "currentI", hint: "int", emphasis: true },
  { kind: "array", id: "answer", label: "answer", source: "answer" },
];

export const LAYOUT: PlanLayout = {
  canvas: "nums",
  panels: [
    { id: "scalars", views: ["currentI"] },
    { id: "answer", views: ["answer"] },
  ],
};

/** What the approach keeps: the row it reads and the outer index it walks. */
export const state: StateEntry[] = [
  { name: "nums", kind: "row", view: "nums" },
  { name: "currentI", kind: "scalar", view: "currentI" },
];

/** Reads the numbers field; the examples and the form both supply it under this key. */
function numbersText(values: Record<string, string>): string {
  return values.nums ?? values.numbers ?? "";
}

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
  id: "brute-force-pairs",
  label: "try every pair",
  summary:
    "Tries each pair of indices in turn and returns the first pair that sums to the target: O(n^2) time, O(1) space.",
  build: (values) => buildPlan(parseNumbers(numbersText(values)), parseTarget(values.target ?? "")),
  setup: (values) => ({
    args: [parseNumbers(numbersText(values)), parseTarget(values.target ?? "")],
    format: (value) => "[" + (value as number[]).join(", ") + "]",
  }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state,
};

export const demo: DemoSpec = {
  id: "two-sum-1",
  label: "1 · Two Sum",
  fields: [
    {
      name: "nums",
      label: "nums",
      hint: "int[]",
      value: INPUT_NUMBERS.join(", "),
      placeholder: "2, 7, 11, 15",
      wide: true,
    },
    { name: "target", label: "target", hint: "int", value: String(INPUT_TARGET), placeholder: "9" },
  ],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  checkReference,
};
