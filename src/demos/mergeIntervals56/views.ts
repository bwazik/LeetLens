import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The intervals row is the canvas: the pointer walks it left to right in start
 * order. The merged row fills up beside it on the rail, and the end value shows
 * how far the last merged interval reaches.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "intervals",
    label: "intervals, sorted by start",
    source: "intervals",
    pointers: [{ name: "at", indexSource: "at" }],
  },
  { kind: "array", id: "merged", label: "merged", source: "merged" },
  { kind: "scalar", id: "end", label: "end", source: "end", emphasis: true },
];

export const LAYOUT: PlanLayout = {
  canvas: "intervals",
  panels: [{ id: "rail", views: ["merged", "end"] }],
};
