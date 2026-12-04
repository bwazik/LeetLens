import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The row of prices is the canvas. A pointer sits on the day the walk is reading,
 * so the viewer can follow the lowest price seen so far and the best profit as the
 * single pass moves from left to right.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "prices",
    label: "prices by day",
    source: "prices",
    pointers: [{ name: "day", indexSource: "cell" }],
  },
  { kind: "scalar", id: "lowest", label: "lowest so far", source: "lowest" },
  { kind: "scalar", id: "best", label: "best profit", source: "best", emphasis: true },
];

export const LAYOUT: PlanLayout = {
  canvas: "prices",
  panels: [{ id: "reads", views: ["lowest", "best"] }],
};
