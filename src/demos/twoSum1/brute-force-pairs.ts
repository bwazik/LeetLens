/**
 * 1, approach: Try every pair.
 *
 * Fix a first index i, scan every later index j, and compare nums[i] + nums[j] with target.
 * Stop at the first match and return both indices.
 * Check each pair of positions with two nested loops and return the first pair whose values
 * sum to the target.
 *
 * The pipeline wrote the parts the proposal and this folder already decided; the
 * TODO comments mark what is left to fill in.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan, type PlanLayout, type ViewSpec } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { parseNumbers, parseTarget } from "./input";

/**
 * The walk, in code. The arguments arrive in this order: numbers, target.
 * The names in WATCH and in the views are the proposal's, so name each parameter after
 * the structure it carries when the two differ (alias it on the first line instead).
 * Put one `// @step key` marker directly after each state change, and keep the
 * default input small enough that the run stays inside the beat band.
 */
export const SOURCE = `function twoSum(numbers, target) {
  const nums = numbers;
  let outerIndex = 0;
  let innerIndex = 0;
  let sum = 0;
  // @step init
  while (outerIndex < nums.length) {
    innerIndex = outerIndex + 1;
    // @step start-inner
    while (innerIndex < nums.length) {
      sum = nums[outerIndex] + nums[innerIndex];
      // @step check
      if (sum === target) {
        // @step found
        return [outerIndex, innerIndex];
      }
      innerIndex = innerIndex + 1;
      // @step next-inner
    }
    outerIndex = outerIndex + 1;
    // @step next-outer
  }
  // @step none
  return [];
}`;

/** The function declared in SOURCE. */
export const ENTRY = "twoSum";

/** Captured at every beat. Every name a view reads, a note mentions, or a collection the
 * code keeps (an answer row it fills, a stack it pushes) belongs here, and gets a view. */
export const WATCH: WatchEntry[] = [
  "nums",
  "outerIndex",
  "innerIndex",
  "target",
  { name: "atOuter", expr: "nums[outerIndex]" },
  { name: "atInner", expr: "innerIndex < nums.length ? nums[innerIndex] : -1" },
  "sum",
  { name: "answer", expr: "beat === 'found' ? [outerIndex, innerIndex] : []" },
];

/** One sentence per beat, named exactly by its marker key; `{name}` comes from WATCH. */
export const NOTES: Record<string, string> = {
  init: "Start with the outer pointer at index {outerIndex}.",
  "start-inner": "Start the inner pointer right after outerIndex at {innerIndex}.",
  check:
    "At indices {outerIndex} and {innerIndex}, the values are {atOuter} and {atInner}, giving sum {sum}.",
  "next-inner":
    "The sum does not match target {target}, so advance the inner pointer to {innerIndex}.",
  "next-outer": "No pair matched with outerIndex, so advance the outer pointer to {outerIndex}.",
  found: "Found a matching pair at indices {outerIndex} and {innerIndex}.",
  none: "Checked all pairs and found no combination summing to {target}.",
};

/** The structures the walk keeps, and the view that draws each: from the proposal. */
export const STATE: StateEntry[] = [
  { name: "nums", kind: "row", view: "nums" },
  { name: "outerIndex", kind: "scalar", view: "outerIndex" },
];

/** One view per structure. Fill in what each kind needs to draw: a row the walk indexes
 * needs `pointers` naming the watched index, a map that lights rows needs `statesSource`. */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "nums",
    label: "nums",
    source: "nums",
    pointers: [
      { name: "i", indexSource: "outerIndex" },
      { name: "j", indexSource: "innerIndex" },
    ],
  },
  { kind: "scalar", id: "outerIndex", label: "outerIndex", source: "outerIndex" },
  { kind: "scalar", id: "sum", label: "sum", source: "sum", emphasis: true },
  { kind: "scalar", id: "answer", label: "answer", source: "answer", hint: "int[]" },
];

export const LAYOUT: PlanLayout = {
  canvas: "nums",
  panels: [{ id: "reads", views: ["outerIndex", "sum", "answer"] }],
};

/** How an answer reads: like the worked examples. Change it when the answer is not a list. */
function formatAnswer(value: unknown): string {
  return Array.isArray(value) ? "[" + value.join(", ") + "]" : String(value);
}

/** The typed values, parsed the way this folder's own input.ts parses them. */
function argsOf(values: Record<string, string>): unknown[] {
  return [parseNumbers(values.numbers ?? ""), parseTarget(values.target ?? "")];
}

export function buildPlan(values: Record<string, string>): Plan {
  const { trace } = runProgram({
    title: "1. Two Sum",
    input: Object.entries(values)
      .map(([name, value]) => name + " = " + value)
      .join(", "),
    source: SOURCE,
    entry: ENTRY,
    args: argsOf(values),
    watch: WATCH,
    notes: NOTES,
    format: formatAnswer,
  });

  return toPlan(trace, { id: "two-sum-1", views: VIEWS, layout: LAYOUT, quote: false });
}

export const approach: ApproachSpec = {
  id: "brute-force-pairs",
  label: "Try Every Pair",
  summary:
    "Check each pair of positions with two nested loops and return the first pair whose values sum to the target.",
  build: (values) => buildPlan(values),
  setup: (values) => ({ args: argsOf(values), format: formatAnswer }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
