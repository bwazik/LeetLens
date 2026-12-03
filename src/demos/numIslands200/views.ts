import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The grid is the canvas, with a ruler so a cell named in the note can be found
 * on the picture. The panel carries the count and the cell being read.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "grid",
    id: "grid",
    label: "grid",
    hint: "up, down, left, right - corners do not count",
    source: "values",
    columnsSource: "cols",
    statesSource: "states",
  },
  {
    kind: "scalar",
    id: "islands",
    label: "islands",
    source: "islands",
    hint: "count",
    emphasis: true,
  },
  { kind: "scalar", id: "at", label: "at", source: "at", hint: "row, col" },
];

export const LEGEND = [
  { label: "land", tone: "bracket" },
  { label: "flooded", tone: "letter" },
];

export const LAYOUT: PlanLayout = {
  canvas: "grid",
  panels: [{ id: "counts", views: ["islands", "at"] }],
};
