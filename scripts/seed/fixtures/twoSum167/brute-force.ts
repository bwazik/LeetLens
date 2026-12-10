/**
 * 167, approach two: every pair.
 *
 * The honest first attempt, kept because comparing it with the pointers is the
 * point: no sorted order is used, i walks forward and j tries everything after
 * it, and the run is as long as the pairs it has to try.
 */
import { runProgram, type WatchEntry } from "../../../../src/lib/trace";
import { toPlan, type Plan, type ViewSpec } from "../../../../src/lib/plan";
import type { ApproachSpec } from "../../../../src/lib/demo";
import { INPUT_NUMBERS, INPUT_TARGET, parseNumbers, parseTarget } from "./input";

export const SOURCE = `function twoSum(numbers, target) {
  const n = numbers.length;
  let i = 0;
  let j = 1;
  let sum = 0;
  // @step init
  while (i < n) {
    j = i + 1;
    while (j < n) {
      sum = numbers[i] + numbers[j];
      // @step compare
      if (sum === target) {
        // @step found
        return [i + 1, j + 1];
      }
      j = j + 1;
    }
    i = i + 1;
  }
  // @step none
  return [];
}`;

/** Function declared in SOURCE. */
export const ENTRY = "twoSum";

/** Captured at every beat. `done` marks the cells the scan has already left behind. */
export const WATCH: WatchEntry[] = [
  "numbers",
  "i",
  "j",
  "sum",
  "target",
  "n",
  {
    name: "done",
    expr: 'numbers.map((v, k) => (k < i ? "out" : k === i || k === j ? "pair" : ""))',
  },
  {
    name: "answer",
    expr: 'beat === "found" ? [i + 1, j + 1] : []',
  },
  { name: "a", expr: "numbers[i]" },
  { name: "b", expr: "numbers[j]" },
  { name: "i1", expr: "i + 1" },
  { name: "i2", expr: "j + 1" },
  { name: "tried", expr: "(i * n - (i * (i + 1)) / 2) + (j - i - 1)" },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  init: "Start at the first pair: i = 0, j = 1, so {a} + {b} comes first.",
  compare: "Try {a} + {b} = {sum}.",
  found: "{sum} is {target}. Return the 1-based positions {i1} and {i2}, after {tried|pair}.",
  none: "Every pair has been tried and none adds to {target}.",
};

export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "numbers",
    label: "numbers",
    source: "numbers",
    tonesSource: "done",
    pointers: [
      { name: "i", indexSource: "i" },
      { name: "j", indexSource: "j" },
    ],
  },
  { kind: "scalar", id: "sum", label: "sum", source: "sum", hint: "int", emphasis: true },
  { kind: "scalar", id: "target", label: "target", source: "target", hint: "int" },
  { kind: "scalar", id: "answer", label: "answer", source: "answer", hint: "int[]" },
];

export function buildPlan(numbers: number[] = INPUT_NUMBERS, target: number = INPUT_TARGET): Plan {
  const nums = numbers.slice();
  const input = "[" + nums.join(", ") + "], target = " + String(target);

  const { trace } = runProgram({
    title: "167. Two Sum II",
    input,
    source: SOURCE,
    entry: ENTRY,
    args: [nums, target],
    watch: WATCH,
    notes: NOTES,
    format: (value) => "[" + (value as number[]).join(", ") + "]",
  });

  return toPlan(trace, {
    id: "two-sum-167",
    views: VIEWS,
    layout: { canvas: "numbers", panels: [{ id: "scalars", views: ["sum", "target", "answer"] }] },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "brute-force",
  label: "Every Pair",
  summary: "Tries every pair in order without using the sort: O(n^2) time and O(1) space.",
  build: (values) =>
    buildPlan(parseNumbers(values.numbers ?? ""), parseTarget(values.target ?? "")),
  setup: (values) => ({
    args: [parseNumbers(values.numbers ?? ""), parseTarget(values.target ?? "")],
    format: (value) => "[" + (value as number[]).join(", ") + "]",
  }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: [{ name: "numbers", kind: "row", view: "numbers" }],
};
