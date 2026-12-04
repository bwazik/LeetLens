import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The row of numbers is the canvas. The walk points at the cell it has just folded
 * into the running value, so the viewer can see each number go in once and the
 * pairs cancel as the same values meet.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "nums",
    label: "nums",
    source: "nums",
    pointers: [{ name: "i", indexSource: "pos" }],
  },
  { kind: "scalar", id: "answer", label: "answer", source: "answer", emphasis: true },
];

export const LAYOUT: PlanLayout = {
  canvas: "nums",
  panels: [{ id: "reads", views: ["answer"] }],
};
