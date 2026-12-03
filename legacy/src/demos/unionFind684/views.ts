import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The sets are the canvas, because "are these two connected?" is the question
 * union-find answers and a box is the answer you can see. The panel carries the
 * parent array - the mechanism - with a pointer on each end of the edge being
 * read, so a merge is a pointer changing in the array and a box changing on the
 * picture at the same time.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "groups",
    id: "sets",
    label: "sets",
    hint: "same box means connected",
    source: "labels",
    rootSource: "roots",
    statesSource: "states",
  },
  {
    kind: "array",
    id: "parent",
    label: "parent",
    source: "parents",
    pointers: [
      { name: "a", indexSource: "at" },
      { name: "b", indexSource: "bt" },
    ],
  },
];

export const LEGEND = [
  { label: "in a set", tone: "bracket" },
  { label: "this edge", tone: "accent" },
  { label: "closes a loop", tone: "danger" },
];

export const LAYOUT: PlanLayout = {
  canvas: "sets",
  panels: [{ id: "parents", views: ["parent"] }],
};
