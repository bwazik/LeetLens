/**
 * 84, approach two: keep a stack of bar indices with non-decreasing heights. When a
 * lower bar arrives, pop the taller bars and finish their rectangles, since a popped
 * bar's span ends just before the current index.
 *
 * Each bar is pushed once and popped once, so the walk is linear. The row of bars is
 * the canvas, the index stack sits in a panel and the best area sits beside it.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan, type PlanLayout, type ViewSpec } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { formatText as format } from "../../lib/format";
import { parseNumbers, INPUT_HEIGHTS } from "./input";

export const SOURCE = `function largestRectangle(heights) {
  let best = 0;
  const indexStack = [];
  for (let i = 0; i <= heights.length; i += 1) {
    const current = i === heights.length ? 0 : heights[i];
    while (indexStack.length > 0 && heights[indexStack[indexStack.length - 1]] >= current) {
      const top = indexStack.pop();
      const left = indexStack.length === 0 ? 0 : indexStack[indexStack.length - 1] + 1;
      best = Math.max(best, heights[top] * (i - left));
      // @step pop-area if i < heights.length
      // @step flush if i === heights.length
    }
    indexStack.push(i);
    // @step push if i < heights.length
  }
  return best;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "largestRectangle";

export const WATCH: WatchEntry[] = [
  { name: "heights", expr: "heights" },
  { name: "indexStack", expr: "indexStack" },
  { name: "best", expr: "best" },
  { name: "barIndex", expr: "i" },
  // The bar that just came off the stack, and the height it was: -1 and 0 at a beat
  // where no bar popped, so the pointer simply is not drawn.
  { name: "poppedAt", expr: "typeof top === 'undefined' ? -1 : top" },
  { name: "poppedHeight", expr: "typeof top === 'undefined' ? 0 : heights[top]" },
  { name: "leftEdge", expr: "typeof left === 'undefined' ? 0 : left" },
  { name: "span", expr: "typeof top === 'undefined' ? 0 : i - left" },
  { name: "area", expr: "typeof top === 'undefined' ? 0 : heights[top] * (i - left)" },
];

export const NOTES: Record<string, string> = {
  "pop-area":
    "Bar {barIndex} is lower than bar {poppedAt}, the top of the stack, so bar {poppedAt} is finished: {poppedHeight} tall and {span} wide, starting at bar {leftEdge}. That is {poppedHeight} × {span} = {area}; best so far {best}.",
  flush:
    "The row is finished, so the bars still waiting come off the stack: bar {poppedAt} is {poppedHeight} tall and {span} wide, starting at bar {leftEdge}, area {area}. Best so far {best}.",
  push: "Bar {barIndex} goes on the stack, now {indexStack}, since bars to its right may still reach back to it. Best so far {best}.",
};

/** The structures this walk keeps: the row of bars, the index stack and the best area. */
export const STATE: StateEntry[] = [
  { name: "heights", kind: "row", view: "bars" },
  { name: "indexStack", kind: "stack", view: "pending" },
  { name: "best", kind: "scalar", view: "best" },
];

/** The views this approach draws: the bars as the canvas, the stack and best area beside them. */
const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "bars",
    label: "heights",
    source: "heights",
    pointers: [
      { name: "bar", indexSource: "barIndex" },
      { name: "popped", indexSource: "poppedAt" },
    ],
  },
  { kind: "stack", id: "pending", label: "index stack", source: "indexStack" },
  { kind: "scalar", id: "best", label: "best", source: "best", emphasis: true },
];

const LAYOUT: PlanLayout = {
  canvas: "bars",
  panels: [{ id: "reads", views: ["pending", "best"] }],
};

/** The same algorithm in C#, mirroring the JavaScript line for line. */
const CSHARP = [
  "static int LargestRectangle(int[] heights) { // @js:1",
  "    var best = 0; // @js:2",
  "    var indexStack = new Stack<int>(); // @js:3",
  "    for (var i = 0; i <= heights.Length; i += 1) { // @js:4",
  "        var current = i == heights.Length ? 0 : heights[i]; // @js:5",
  "        while (indexStack.Count > 0 && heights[indexStack.Peek()] >= current) { // @js:6",
  "            var top = indexStack.Pop(); // @js:7",
  "            var left = indexStack.Count == 0 ? 0 : indexStack.Peek() + 1; // @js:8",
  "            best = Math.Max(best, heights[top] * (i - left)); // @js:9",
  "            // @js:10",
  "        } // @js:11",
  "        indexStack.Push(i); // @js:12",
  "        // @js:13",
  "    } // @js:14",
  "    return best; // @js:15",
  "} // @js:16",
];

export function buildPlan(heightsText: string = INPUT_HEIGHTS): Plan {
  const heights = parseNumbers(heightsText);

  const { trace } = runProgram({
    title: "84. Largest Rectangle in Histogram",
    input: heights.join(", "),
    source: SOURCE,
    entry: ENTRY,
    args: [heights],
    watch: WATCH,
    notes: NOTES,
    context: {},
    format,
  });

  return toPlan(trace, {
    id: "largest-rectangle-in-histogram-84",
    views: VIEWS,
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "monotonic-stack",
  label: "monotonic stack",
  summary:
    "A stack of indices with non-decreasing heights. A lower bar pops the taller ones and finishes their rectangles, since each popped bar's span ends just before the current index. Each bar is pushed and popped once: O(n).",
  build: (values) => buildPlan(values.heights ?? ""),
  setup: (values) => {
    const heights = parseNumbers(values.heights ?? "");
    return { args: [heights], context: {}, format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
