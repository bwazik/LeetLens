import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The list is the canvas: nodes joined by arrows, and the arrows are what the
 * problem is about. prev and curr hang over the nodes they are on, and the same
 * two values sit in the panel so the reader can watch them move.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "linked",
    id: "list",
    label: "list",
    source: "values",
    nextSource: "nexts",
    pointers: [
      { name: "prev", indexSource: "prevIndex" },
      { name: "upcoming", indexSource: "upcomingIndex" },
      { name: "curr", indexSource: "currIndex" },
    ],
    actor: "curr",
    hint: "nodes and next",
  },
  { kind: "scalar", id: "prev", label: "prev", source: "prevValue", hint: "node", emphasis: true },
  { kind: "scalar", id: "curr", label: "curr", source: "currValue", hint: "node" },
];

export const LAYOUT: PlanLayout = {
  canvas: "list",
  panels: [{ id: "pointers", views: ["prev", "curr"] }],
};
