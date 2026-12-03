import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The graph is the canvas, arrows pointing from a person to the people richer than
 * them, because that is the direction the question travels. The call stack sits
 * beside it - this is a recursion, so the frames are half the story - and the
 * answers fill in one at a time along the bottom.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "graph",
    id: "people",
    label: "who is richer",
    hint: "arrows point at the people with more; the node being asked is lit",
    source: "labels",
    columnSource: "columns",
    statesSource: "statuses",
    edgesSource: "edges",
  },
  { kind: "stack", id: "frames", label: "call stack", source: "frames", hint: "bottom to top" },
  { kind: "array", id: "answers", label: "answers", source: "answers" },
];

export const LAYOUT: PlanLayout = {
  canvas: "people",
  panels: [
    { id: "stack", views: ["frames"] },
    { id: "reads", views: ["answers"] },
  ],
};
