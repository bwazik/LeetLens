import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The graph is the canvas: a course sits right of everything it waits on, and
 * every node carries the count the algorithm reads. The frontier is a queue, so
 * it is drawn as one; the two numbers under it say how far the order has got.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "graph",
    id: "g",
    label: "graph",
    hint: "an arrow points from a course to what needs it",
    source: "labels",
    columnSource: "column",
    degreeSource: "degree",
    statesSource: "states",
    edgesSource: "edges",
  },
  {
    kind: "queue",
    id: "frontier",
    label: "frontier",
    hint: "front to back",
    source: "frontier",
    idsSource: "frontierIds",
  },
  { kind: "scalar", id: "at", label: "taking", source: "at", hint: "int" },
  { kind: "scalar", id: "drained", label: "ordered", source: "drained", hint: "courses" },
];

export const LEGEND = [
  { label: "waiting", tone: "bracket" },
  { label: "done", tone: "letter" },
  { label: "stuck", tone: "danger" },
];

export const LAYOUT: PlanLayout = {
  canvas: "g",
  panels: [
    { id: "frontier", views: ["frontier"] },
    { id: "counts", views: ["at", "drained"] },
  ],
};
