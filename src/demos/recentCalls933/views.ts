import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The queue is the canvas, because here the queue is the whole answer: the front
 * is where things leave and the back is where they arrive. The two numbers the
 * method works with sit in the panel.
 */
export const VIEWS: ViewSpec[] = [
  { kind: "queue", id: "q", label: "q", source: "q", hint: "front to back" },
  { kind: "scalar", id: "t", label: "t", source: "t", hint: "int", emphasis: true },
  { kind: "scalar", id: "count", label: "count", source: "count", hint: "int" },
  { kind: "array", id: "answers", label: "answers", source: "counts" },
];

export const LAYOUT: PlanLayout = {
  canvas: "q",
  panels: [
    { id: "scalars", views: ["t", "count"] },
    { id: "answers", views: ["answers"] },
  ],
};
