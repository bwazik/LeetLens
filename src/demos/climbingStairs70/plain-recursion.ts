/**
 * 70, approach one: count the ways by asking the two steps below, with no saved results.
 *
 * Every call goes onto the call stack, including the two base cases, and comes off
 * again with the number it returns, so each call and each return has its own beat.
 * The walk repeats work on purpose: this is the picture the memo approach improves on.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { VIEWS, LAYOUT } from "./views";
import { parseN, INPUT_N } from "./input";
import { formatText as format } from "../../lib/format";

export const SOURCE = `function climbingStairs(n) {
  const callStack = [];
  let currentStep = n;
  let returned = 0;
  function ways(step) {
    currentStep = step;
    callStack.push("ways(" + step + ")");
    // @step enter
    if (step <= 2) {
      returned = step;
      callStack.pop();
      // @step base
      return step;
    }
    const below = ways(step - 1);
    const twoBelow = ways(step - 2);
    const total = below + twoBelow;
    returned = total;
    currentStep = step;
    callStack.pop();
    // @step return if step < n
    // @step done if step >= n
    return total;
  }
  return ways(n);
}`;

/** Function declared in SOURCE. */
export const ENTRY = "climbingStairs";

export const WATCH: WatchEntry[] = [
  { name: "callStack", expr: "callStack" },
  { name: "currentStep", expr: "currentStep" },
  // With no call on the stack, nothing is being asked about: the box says so
  // rather than keeping the step of a call that just came off it. This covers the
  // last beat and the short walk where the base case is the whole walk.
  { name: "stepShown", expr: "callStack.length === 0 ? 'none' : currentStep" },
  { name: "returned", expr: "returned" },
];

export const NOTES: Record<string, string> = {
  enter: "ways({currentStep}) goes onto the call stack and asks the two steps below it.",
  base: "ways({currentStep}) is a base case: it asks nothing further and returns {returned}.",
  return: "ways({currentStep}) comes off the stack with {returned}, the sum of the two answers below it.",
  done: "ways({currentStep}) is the top call: it comes off the stack with {returned}, so that is the answer.",
};

/**
 * The structures this walk keeps: the call stack and the step being asked about.
 * Both are on screen.
 */
export const STATE: StateEntry[] = [
  { name: "callStack", kind: "stack", view: "stack" },
  { name: "stepShown", kind: "scalar", view: "step" },
  { name: "returned", kind: "scalar", view: "returns" },
];

export function buildPlan(nText: string = INPUT_N): Plan {
  const n = parseN(nText);

  const { trace } = runProgram({
    title: "70. Climbing Stairs",
    input: String(n),
    source: SOURCE,
    entry: ENTRY,
    args: [n],
    watch: WATCH,
    notes: NOTES,
    context: {},
    format,
  });

  return toPlan(trace, {
    id: "climbing-stairs-70",
    views: VIEWS,
    layout: LAYOUT,
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "plain-recursion",
  label: "Plain Recursion",
  summary:
    "Count the ways to reach the top by asking how many ways reach the two steps below, with no saved results. The same steps are counted again and again, so the walk grows exponentially.",
  build: (values) => buildPlan(values.n ?? ""),
  setup: (values) => {
    const n = parseN(values.n ?? "");
    return { args: [n], context: {}, format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
