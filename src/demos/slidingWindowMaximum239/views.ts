import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The list of numbers is the canvas, with a pointer on the index the walk has just
 * read. The window of indexes sits in a queue beside it, front to back, and the
 * best value of the window is a scalar, so the deque's shape and the answer read
 * together.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "nums",
    label: "nums",
    source: "nums",
    pointers: [{ name: "i", indexSource: "i" }],
  },
  { kind: "queue", id: "window", label: "window (indexes)", source: "window" },
  { kind: "scalar", id: "best", label: "best", source: "best", emphasis: true },
];

export const LAYOUT: PlanLayout = {
  canvas: "nums",
  panels: [{ id: "window", views: ["window", "best"] }],
};
