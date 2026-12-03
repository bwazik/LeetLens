import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The grid is the canvas: a cell that has been taken is tinted, the cell the
 * cursor is on is lit, and the rest wait. The answer is built in a row below it, so
 * the spiral order is something you can read off the picture as it goes.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "grid",
    id: "grid",
    label: "matrix",
    source: "values",
    columnsSource: "cols",
    statesSource: "states",
  },
  { kind: "array", id: "out", label: "spiral order", source: "out" },
  { kind: "scalar", id: "heading", label: "heading", source: "heading", emphasis: true },
];

export const LEGEND = [
  { label: "still to visit", tone: "bracket" },
  { label: "taken", tone: "letter" },
  { label: "the cursor", tone: "accent" },
];

export const LAYOUT: PlanLayout = {
  canvas: "grid",
  panels: [{ id: "answer", views: ["out", "heading"] }],
};
