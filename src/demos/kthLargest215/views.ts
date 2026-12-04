import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The heap is the canvas: the array with its indices, and the arcs that make the
 * same cells a tree. The root is the answer, so it carries the accent, and the two
 * numbers that decide how much of the heap is kept sit in the panel.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "heap",
    id: "h",
    label: "h",
    source: "h",
    sizeSource: "size",
    statesSource: "states",
    hint: "min-heap",
  },
  { kind: "scalar", id: "k", label: "k", source: "k", hint: "int", emphasis: true },
  { kind: "scalar", id: "root", label: "root", source: "root", hint: "int" },
  { kind: "scalar", id: "answer", label: "answer", source: "answer", hint: "int", emphasis: true },
];

export const LAYOUT: PlanLayout = {
  canvas: "h",
  panels: [{ id: "scalars", views: ["k", "root", "answer"] }],
};
