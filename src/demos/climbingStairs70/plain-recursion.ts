/**
 * 70, approach one: count the ways by asking the two steps below, with no saved results.
 *
 * Each call that has more than two steps left pushes its step onto the call stack,
 * asks for the two steps below it, and pops itself off once both answers are in.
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
  function ways(step) {
    if (step <= 2) return step;
    currentStep = step;
    callStack.push("ways(" + step + ")");
    // @step push
    const below = ways(step - 1);
    const twoBelow = ways(step - 2);
    const total = below + twoBelow;
    callStack.pop();
    // @step pop
    return total;
  }
  const answer = ways(n);
  // @step done
  return answer;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "climbingStairs";

export const WATCH: WatchEntry[] = [
  { name: "callStack", expr: "callStack" },
  { name: "currentStep", expr: "currentStep" },
];

export const NOTES: Record<string, string> = {
  push: "Step {currentStep} goes onto the call stack and waits for the two answers below it.",
  pop: "Both answers are in, so this call adds them and comes off the stack, leaving {callStack} waiting.",
  done: "The top call has returned, so the stack is empty and the answer is ready.",
};

/**
 * The structures this walk keeps: the call stack and the step being asked about.
 * Both are on screen.
 */
export const STATE: StateEntry[] = [
  { name: "callStack", kind: "stack", view: "stack" },
  { name: "currentStep", kind: "scalar", view: "step" },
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
