import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { VIEWS, LAYOUT } from "./views";
import { parseHeights, INPUT_HEIGHT } from "./input";
import { formatText as format } from "../../lib/format";

export const SOURCE = `function maxArea(height) {
  let left = 0;
  let right = height.length - 1;
  let maxArea = 0;
  let area = 0;
  // @step init
  while (left < right) {
    area = Math.min(height[left], height[right]) * (right - left);
    if (area > maxArea) {
      maxArea = area;
    }
    if (height[left] < height[right]) {
      left = left + 1;
      // @step move-left if left < right
      // @step done if left >= right
    } else {
      right = right - 1;
      // @step move-right if left < right
      // @step done if left >= right
    }
  }
  return maxArea;
}`;

export const ENTRY = "maxArea";

export const WATCH: WatchEntry[] = [
  { name: "height", expr: "height" },
  { name: "left", expr: "left" },
  { name: "right", expr: "right" },
  { name: "maxArea", expr: "maxArea" },
  { name: "area", expr: "area" },
];

export const NOTES: Record<string, string> = {
  init: "Start with left at 0 and right at {right}. Max area is {maxArea}.",
  "move-left":
    "Height at left ({height}[{left}]) is smaller, so move left pointer inward to {left}. Area was {area}.",
  "move-right":
    "Height at right ({height}[{right}]) is smaller or equal, so move right pointer inward to {right}. Area was {area}.",
  done: "Pointers have met. The maximum area found is {maxArea}.",
};

export const STATE: StateEntry[] = [
  { name: "height", kind: "row", view: "heights" },
  { name: "maxArea", kind: "scalar", view: "maxArea" },
];

export function buildPlan(heightText: string = INPUT_HEIGHT): Plan {
  const height = parseHeights(heightText);

  const { trace } = runProgram({
    title: "11. Container With Most Water",
    input: JSON.stringify(height),
    source: SOURCE,
    entry: ENTRY,
    args: [height],
    watch: WATCH,
    notes: NOTES,
    format,
  });

  return toPlan(trace, {
    id: "container-with-most-water-two-pointers-11",
    views: VIEWS,
    layout: LAYOUT,
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "two-pointers",
  label: "Two Pointers",
  summary:
    "Start with pointers at both ends and move the shorter line inward, tracking the maximum area formed.",
  build: (values) => buildPlan(values.height ?? ""),
  setup: (values) => {
    const height = parseHeights(values.height ?? "");
    return { args: [height], format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
