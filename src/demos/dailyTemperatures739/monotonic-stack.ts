/**
 * 739, approach two: keep a stack of days still waiting for a warmer day.
 *
 * The stack holds day indices with temperatures decreasing from bottom to top. A
 * new day resolves every colder day on top of the stack, so each day is pushed and
 * popped at most once: O(n). A beat is one state change, not one day: a day coming
 * off the stack with its answer written, or a day going on the stack to wait.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { STACK_VIEWS, STACK_LAYOUT } from "./views";
import { parseNumbers, INPUT_TEMPERATURES } from "./input";
import { formatList as format } from "../../lib/format";

export const SOURCE = `function dailyTemperatures(temperatures) {
  const answer = new Array(temperatures.length).fill(0);
  const stack = [];
  let i = 0;
  for (i = 0; i < temperatures.length; i += 1) {
    while (stack.length > 0 && temperatures[i] > temperatures[stack[stack.length - 1]]) {
      const j = stack.pop();
      answer[j] = i - j;
      // @step pop
    }
    stack.push(i);
    // @step push
  }
  // @step done
  return answer;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "dailyTemperatures";

export const WATCH: WatchEntry[] = [
  { name: "waits", expr: "answer" },
  { name: "tones", expr: "tonesOf(answer)" },
  { name: "temps", expr: "temperatures" },
  { name: "waiting", expr: "stack" },
  { name: "dayAt", expr: "dayOf(i)" },
  { name: "todayTemp", expr: "temperatures[dayOf(i)]" },
  { name: "popped", expr: "j" },
  { name: "poppedTemp", expr: "temperatures[j]" },
  { name: "gap", expr: "i - j" },
  { name: "depth", expr: "stack.length" },
];

export const NOTES: Record<string, string> = {
  pop: "Today's {todayTemp} beats day {popped} at {poppedTemp}, so day {popped} comes off the stack with answer {gap}.",
  push: "Day {dayAt} is {todayTemp}. Nothing colder is left on top of the stack, so it goes on and waits. Waiting now: {depth}.",
  done: "Every day has been pushed. Days still waiting at the end: {depth}. None of them met a warmer day, so their answers stay 0.",
};

/**
 * The structures this walk keeps: the row it reads, the row it fills, and the
 * stack of days still waiting. Every one of them is on screen.
 */
export const STATE: StateEntry[] = [
  { name: "temps", kind: "row", view: "temps" },
  { name: "waits", kind: "row", view: "waits" },
  { name: "waiting", kind: "stack", view: "waiting" },
];

/** The same algorithm in C#, mirroring the JavaScript line for line. */
const CSHARP = [
  "static int[] DailyTemperatures(int[] temperatures) { // @js:1",
  "    var answer = new int[temperatures.Length]; // @js:2",
  "    var stack = new Stack<int>(); // @js:3",
  "    int i = 0; // @js:4",
  "    for (i = 0; i < temperatures.Length; i += 1) { // @js:5",
  "        while (stack.Count > 0 && temperatures[i] > temperatures[stack.Peek()]) { // @js:6",
  "            var j = stack.Pop(); // @js:7",
  "            answer[j] = i - j; // @js:8",
  "        } // @js:9",
  "        stack.Push(i); // @js:10",
  "    } // @js:11",
  "    return answer; // @js:12",
  "} // @js:13",
];

/** Context for the watch expressions: the row length fixes the cell count. */
function contextFor(length: number) {
  return {
    tonesOf: (cells: number[]) => cells.map((value) => (value === 0 ? "out" : "")),
    dayOf: (day: number) => Math.min(day, length - 1),
  };
}

export function buildPlan(temperaturesText: string = INPUT_TEMPERATURES): Plan {
  const temperatures = parseNumbers(temperaturesText);
  const context = contextFor(temperatures.length);

  const { trace } = runProgram({
    title: "739. Daily Temperatures",
    input: temperatures.join(", "),
    source: SOURCE,
    entry: ENTRY,
    args: [temperatures],
    watch: WATCH,
    notes: NOTES,
    context,
    format,
  });

  return toPlan(trace, {
    id: "daily-temperatures-739",
    views: STACK_VIEWS,
    layout: STACK_LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "monotonic-stack",
  label: "monotonic stack of waiting days",
  summary:
    "Keep a stack of days still waiting for a warmer day, with temperatures decreasing from bottom to top. Each new day pops and resolves every colder day on top, so each day is pushed and popped at most once: O(n).",
  build: (values) => buildPlan(values.temperatures ?? ""),
  setup: (values) => {
    const temperatures = parseNumbers(values.temperatures ?? "");
    return { args: [temperatures], context: contextFor(temperatures.length), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
