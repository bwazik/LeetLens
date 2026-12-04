/**
 * 155, approach: Stack of value and running minimum.
 *
 * push computes min(value, top pair's minimum) and pushes the pair; pop removes the top
 * pair; top reads the value of the top pair; getMin reads the minimum of the top pair. Every
 * operation touches only the top, so each is O(1).
 * Store each value with the minimum of the stack at the moment it was pushed, so the top
 * pair always holds the current minimum.
 *
 * The pipeline wrote the parts the proposal and this folder already decided; the
 * TODO comments mark what is left to fill in.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan, type PlanLayout, type ViewSpec } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { parseOps } from "./input";

/**
 * The walk, in code. The arguments arrive in this order: ops.
 * The names in WATCH and in the views are the proposal's, so name each parameter after
 * the structure it carries when the two differ (alias it on the first line instead).
 * Put one `// @step key` marker directly after each state change, and keep the
 * default input small enough that the run stays inside the beat band. A marker after
 * a line that changes nothing a view draws is a beat that repaints the same picture,
 * so every beat has to change something on screen.
 */
export const SOURCE = `function minStack(ops) {
  const pairStack = [];
  const answers = [];
  let currentMin = "none";
  // @step open
  for (let k = 0; k < ops.length; k = k + 1) {
    const op = ops[k];
    if (op.startsWith("push")) {
      const val = Number(op.split(" ")[1]);
      const minSoFar = pairStack.length === 0 ? val : Math.min(val, pairStack[pairStack.length - 1][1]);
      pairStack.push([val, minSoFar]);
      currentMin = String(minSoFar);
      // @step push if k < ops.length - 1
    } else if (op === "pop") {
      pairStack.pop();
      currentMin = pairStack.length === 0 ? "none" : String(pairStack[pairStack.length - 1][1]);
      // @step pop if k < ops.length - 1
    } else if (op === "top") {
      const topVal = pairStack[pairStack.length - 1][0];
      currentMin = String(topVal);
      answers.push(topVal);
      // @step top if k < ops.length - 1
    } else {
      const minVal = pairStack[pairStack.length - 1][1];
      currentMin = String(minVal);
      answers.push(minVal);
      // @step min if k < ops.length - 1
    }
  }
  return answers;
}`;

/** The function declared in SOURCE. */
export const ENTRY = "minStack";

/** Captured at every beat. Every name a view reads, a note mentions, or a collection the
 * code keeps (an answer row it fills, a stack it pushes) belongs here, and gets a view. */
export const WATCH: WatchEntry[] = [
  "pairStack",
  "currentMin",
  "op",
  "answers",
  { name: "pushed", expr: "typeof val === 'undefined' ? 'none' : val" },
  { name: "depth", expr: "pairStack.length" },
];

/** One sentence per beat, named exactly by its marker key; `{name}` comes from WATCH. */
export const NOTES: Record<string, string> = {
  open: "The pair stack starts empty, ready to store each value along with the minimum at that point.",
  push: "pushed {pushed} with running minimum {currentMin}, keeping the current minimum right at the top.",
  pop: "Popped the top pair, restoring the previous minimum: {currentMin}.",
  top: "Read the top value of the stack: {currentMin}, recording it to answers.",
  min: "Read the minimum from the top pair: {currentMin}, recording it to answers.",
};

/** The structures the walk keeps, and the view that draws each: from the proposal. */
export const STATE: StateEntry[] = [
  { name: "pairStack", kind: "stack", view: "pairStack" },
  { name: "currentMin", kind: "scalar", view: "currentMin" },
];

/** One view per structure. Fill in what each kind needs to draw: a row the walk indexes
 * needs `pointers` naming the watched index, a map that lights rows needs `statesSource`. */
export const VIEWS: ViewSpec[] = [
  {
    kind: "stack",
    id: "pairStack",
    label: "pair stack",
    source: "pairStack",
    hint: "bottom to top",
  },
  { kind: "scalar", id: "currentMin", label: "current min", source: "currentMin", emphasis: true },
  { kind: "array", id: "answers", label: "answers", source: "answers" },
];

export const LAYOUT: PlanLayout = {
  canvas: "pairStack",
  panels: [
    { id: "reads", views: ["currentMin"] },
    { id: "answers-panel", views: ["answers"] },
  ],
};

/** How an answer reads: like the worked examples. Change it when the answer is not a list. */
function formatAnswer(value: unknown): string {
  return Array.isArray(value) ? "[" + value.join(", ") + "]" : String(value);
}

/** The typed values, parsed the way this folder's own input.ts parses them. */
function argsOf(values: Record<string, string>): unknown[] {
  return [parseOps(values.ops ?? "")];
}

export function buildPlan(values: Record<string, string>): Plan {
  const { trace } = runProgram({
    title: "155. Min Stack",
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

  return toPlan(trace, { id: "min-stack-155", views: VIEWS, layout: LAYOUT, quote: false });
}

export const approach: ApproachSpec = {
  id: "pair-stack",
  label: "Stack of Value and Running Minimum",
  summary:
    "Store each value with the minimum of the stack at the moment it was pushed, so the top pair always holds the current minimum.",
  build: (values) => buildPlan(values),
  setup: (values) => ({ args: argsOf(values), format: formatAnswer }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
