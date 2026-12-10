/**
 * 167, approach one: two pointers.
 *
 * SOURCE is one string: it runs and it is what the panel mirrors. The `// @step`
 * lines are the beats, and the drawing-only values (the window tone, the answer
 * so far) are `WATCH` expressions over the algorithm's own variables, so no
 * state is assembled by hand between statements.
 */
import { runProgram, type WatchEntry } from "../../../../src/lib/trace";
import { toPlan, type Plan, type ViewSpec } from "../../../../src/lib/plan";
import type { ApproachSpec } from "../../../../src/lib/demo";
import { INPUT_NUMBERS, INPUT_TARGET, parseNumbers, parseTarget } from "./input";

export const SOURCE = `function twoSum(numbers, target) {
  let l = 0;
  let r = numbers.length - 1;
  let sum = 0;
  // @step init
  while (l < r) {
    sum = numbers[l] + numbers[r];
    if (sum === target) {
      // @step found
      return [l + 1, r + 1];
    }
    if (sum < target) {
      // @step compare
      l = l + 1;
      // @step move-l
    } else {
      // @step compare
      r = r - 1;
      // @step move-r
    }
  }
  // @step none
  return [];
}`;

/** Function declared in SOURCE. */
export const ENTRY = "twoSum";

/**
 * Captured at every beat. `window` and `answer` are computed from l and r: they
 * are what the drawing needs and the algorithm does not keep, and a derived
 * array keeps its identity between beats so the view animates instead of
 * remounting.
 */
export const WATCH: WatchEntry[] = [
  "numbers",
  "l",
  "r",
  "sum",
  "target",
  { name: "window", expr: 'numbers.map((n, k) => (k < l || k > r ? "out" : ""))' },
  {
    name: "answer",
    expr: "sum === target && l < r && numbers[l] + numbers[r] === target ? [l + 1, r + 1] : []",
  },
  { name: "a", expr: "beat === 'init' ? undefined : numbers[l]" },
  { name: "b", expr: "beat === 'init' ? undefined : numbers[r]" },
  { name: "i1", expr: "beat === 'init' ? undefined : l + 1" },
  { name: "i2", expr: "beat === 'init' ? undefined : r + 1" },
  {
    name: "side",
    expr: 'beat === "init" ? undefined : sum === target ? "equal to" : sum < target ? "less than" : "more than"',
  },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  init: "Start at both ends: l = 0, r = {r}.",
  found:
    "sum = {a} + {b} = {sum} matches {target}. Return the 1-based positions {i1} and {i2}.",
  compare: "sum = {a} + {b} = {sum}, {side} {target}.",
  "move-l": "{sum} is too small, so l moves right to {l}.",
  "move-r": "{sum} is too big, so r moves left to {r}.",
  none: "l met r with no pair adding to {target}.",
};

export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "numbers",
    label: "numbers",
    source: "numbers",
    tonesSource: "window",
    pointers: [
      { name: "l", indexSource: "l" },
      { name: "r", indexSource: "r" },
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
  id: "two-pointers",
  label: "Two Pointers",
  summary: "Both ends move inward, so each cell is looked at once: O(n) time and O(1) space.",
  build: (values) =>
    buildPlan(parseNumbers(values.numbers ?? ""), parseTarget(values.target ?? "")),
  setup: (values) => ({
    args: [parseNumbers(values.numbers ?? ""), parseTarget(values.target ?? "")],
    format: (value) => "[" + (value as number[]).join(", ") + "]",
  }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: [{ name: "numbers", kind: "row", view: "numbers" }],
};
