/**
 * 1, the brute-force approach: try every pair of indices.
 *
 * The outer index walks the row and the inner index looks at every later cell.
 * The beats sit on the moves a reader has to see: start the scan, rule out a
 * pair, move the first index on, and stop at the first pair whose sum matches.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec } from "../../lib/demo";
import { parseNumbers, parseTarget } from "./input";
import { VIEWS, LAYOUT } from "./views";

const SOURCE = `function twoSum(nums, target) {
  let currentI = 0;
  let j = 0;
  let answer = [];
  // @step start
  while (currentI < nums.length) {
    j = currentI + 1;
    // @step scan
    while (j < nums.length) {
      if (nums[currentI] + nums[j] === target) {
        answer = [currentI, j];
        // @step found
        return answer;
      }
      j = j + 1;
      // @step skip
    }
    currentI = currentI + 1;
    // @step next
  }
  // @step none
  return [];
}`;

const ENTRY = "twoSum";

/** Captured at every beat; `answer` is what the function is about to return. */
const WATCH: WatchEntry[] = ["nums", "currentI", "j", "answer"];

/** One sentence per beat; `{name}` is filled from the captured values. */
const NOTES: Record<string, string> = {
  start: "Start with the first index; no pair has been tried yet.",
  scan: "Pair index {currentI} with the later indices, starting at {j}.",
  skip: "That pair missed; the next index to try with {currentI} is {j}.",
  found: "Cells {currentI} and {j} sum to the target, so the answer is {answer}.",
  next: "No later index worked for {currentI}; move on to the next first index.",
  none: "Every pair was tried and none sums to the target.",
};

export const state: ApproachSpec["state"] = [
  { name: "nums", kind: "row", view: "nums" },
  { name: "currentI", kind: "scalar", view: "currentI" },
];

export function buildPlan(nums: number[], target: number): Plan {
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
    id: "brute-force-pairs",
    views: VIEWS,
    layout: LAYOUT,
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "brute-force-pairs",
  label: "try every pair",
  summary:
    "Tries each pair of indices with nested loops and stops at the first pair that sums to the target: O(n^2) time, O(1) space.",
  build: (values) => buildPlan(parseNumbers(values.nums ?? ""), parseTarget(values.target ?? "")),
  setup: (values) => ({
    args: [parseNumbers(values.nums ?? ""), parseTarget(values.target ?? "")],
    format: (value) => "[" + (value as number[]).join(", ") + "]",
  }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state,
};
