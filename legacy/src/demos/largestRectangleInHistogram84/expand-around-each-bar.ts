/**
 * 84, approach one: treat every bar as the rectangle's height and grow left and
 * right while the bars stay at least that tall.
 *
 * Simple and correct, but each bar rescans the histogram on its own, so the walk
 * can revisit the same bars many times. The row of bars is the canvas and the best
 * area so far sits beside it.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan, type PlanLayout, type ViewSpec } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { formatText as format } from "../../lib/format";
import { parseNumbers, INPUT_HEIGHTS } from "./input";

export const SOURCE = `function largestRectangle(heights) {
  let best = 0;
  for (let i = 0; i < heights.length; i += 1) {
    let left = i;
    let right = i;
    while (left > 0 && heights[left - 1] >= heights[i]) {
      left -= 1;
      // @step grow-left
    }
    while (right < heights.length - 1 && heights[right + 1] >= heights[i]) {
      right += 1;
      // @step grow-right
    }
    best = Math.max(best, heights[i] * (right - left + 1));
    // @step bar
  }
  return best;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "largestRectangle";

export const WATCH: WatchEntry[] = [
  { name: "heights", expr: "heights" },
  { name: "best", expr: "best" },
  { name: "barIndex", expr: "i" },
  { name: "leftEdge", expr: "left" },
  { name: "rightEdge", expr: "right" },
];

export const NOTES: Record<string, string> = {
  "grow-left":
    "Bar {barIndex} keeps reaching left: the left edge is now {leftEdge}, and every bar there is at least as tall.",
  "grow-right": "Bar {barIndex} keeps reaching right: the right edge is now {rightEdge}.",
  bar: "Bar {barIndex} as the height spans {leftEdge} to {rightEdge}. The best area so far is {best}.",
};

/** The structures this walk keeps: the row of bars and the best area. */
export const STATE: StateEntry[] = [
  { name: "heights", kind: "row", view: "bars" },
  { name: "best", kind: "scalar", view: "best" },
];

/** The views this approach draws: the bars as the canvas, the best area beside them. */
const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "bars",
    label: "heights",
    source: "heights",
    pointers: [
      { name: "bar", indexSource: "barIndex" },
      { name: "left", indexSource: "leftEdge" },
      { name: "right", indexSource: "rightEdge" },
    ],
  },
  { kind: "scalar", id: "best", label: "best", source: "best", emphasis: true },
];

const LAYOUT: PlanLayout = {
  canvas: "bars",
  panels: [{ id: "reads", views: ["best"] }],
};

/** The same algorithm in C#, mirroring the JavaScript line for line. */
const CSHARP = [
  "static int LargestRectangle(int[] heights) { // @js:1",
  "    var best = 0; // @js:2",
  "    for (var i = 0; i < heights.Length; i += 1) { // @js:3",
  "        var left = i; // @js:4",
  "        var right = i; // @js:5",
  "        while (left > 0 && heights[left - 1] >= heights[i]) { // @js:6",
  "            left -= 1; // @js:7",
  "            // @js:8",
  "        } // @js:9",
  "        while (right < heights.Length - 1 && heights[right + 1] >= heights[i]) { // @js:10",
  "            right += 1; // @js:11",
  "            // @js:12",
  "        } // @js:13",
  "        best = Math.Max(best, heights[i] * (right - left + 1)); // @js:14",
  "        // @js:15",
  "    } // @js:16",
  "    return best; // @js:17",
  "} // @js:18",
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
  id: "expand-around-each-bar",
  label: "expand around each bar",
  summary:
    "Each bar is tried as the height, widening left and right while bars stay at least that tall. Simple and correct, but each bar rescans the histogram: O(n^2) in the worst case.",
  build: (values) => buildPlan(values.heights ?? ""),
  setup: (values) => {
    const heights = parseNumbers(values.heights ?? "");
    return { args: [heights], context: {}, format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
