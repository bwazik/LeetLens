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
    // @step bar-start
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
  // @step done
  return best;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "largestRectangle";

export const WATCH: WatchEntry[] = [
  { name: "heights", expr: "heights" },
  { name: "best", expr: "best" },
  { name: "barIndex", expr: "typeof i === 'undefined' ? -1 : i" },
  { name: "leftEdge", expr: "typeof left === 'undefined' ? -1 : left" },
  { name: "rightEdge", expr: "typeof right === 'undefined' ? -1 : right" },
  { name: "height", expr: "typeof i === 'undefined' ? 0 : heights[i]" },
  { name: "width", expr: "typeof right === 'undefined' ? 0 : right - left + 1" },
  { name: "area", expr: "beat === 'bar' ? heights[i] * (right - left + 1) : ''" },
];

export const NOTES: Record<string, string> = {
  "bar-start": "Bar {barIndex}, height {height}: widen while the neighbours are at least that tall.",
  "grow-left":
    "Bar {barIndex} at height {height} keeps reaching left: the left edge is now {leftEdge}, and every bar there is at least as tall.",
  "grow-right":
    "Bar {barIndex} at height {height} keeps reaching right: the right edge is now {rightEdge}.",
  done: "Every bar has been tried as the height, so the largest rectangle is {best}.",
  bar: "Bar {barIndex} at height {height} spans {leftEdge} to {rightEdge}: {width|cell} wide, area {area}. Best so far {best}.",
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
  { kind: "scalar", id: "area", label: "area", source: "area", hint: "this bar" },
];

const LAYOUT: PlanLayout = {
  canvas: "bars",
  panels: [{ id: "reads", views: ["best", "area"] }],
};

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
    quote: false,
  });
}

export const approach: ApproachSpec = {
  // Every bar gets a start beat plus its grows: six bars run past the 16-beat default.
  beats: 26,
  id: "expand-around-each-bar",
  label: "Expand Around Each Bar",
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
