import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The bars are the canvas. The best rectangle so far is a scalar beside them.
 * The expand-around-each-bar approach keeps no stack, so it gets only these two views.
 */
export const VIEWS: ViewSpec[] = [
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

export const LAYOUT: PlanLayout = {
  canvas: "bars",
  panels: [{ id: "reads", views: ["best"] }],
};

/**
 * The monotonic-stack approach also keeps the index stack. It sits in a panel beside
 * the best value so the pending bars can be read off next to the row.
 */
export const STACK_VIEWS: ViewSpec[] = [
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

export const STACK_LAYOUT: PlanLayout = {
  canvas: "bars",
  panels: [{ id: "reads", views: ["pending", "best"] }],
};
