import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The table is the canvas: the same cells from the first beat to the last, with
 * two arrows into the cell being written. The panel names the cell and shows the
 * number it just got.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "grid",
    id: "dp",
    label: "paths into each cell",
    hint: "each cell is the cell above it plus the cell to its left",
    source: "values",
    columnsSource: "cols",
    statesSource: "states",
    pairsSource: "pairs",
  },
  {
    kind: "scalar",
    id: "paths",
    label: "paths",
    source: "paths",
    hint: "into this cell",
    emphasis: true,
  },
  { kind: "scalar", id: "cell", label: "cell", source: "cell", hint: "row, column" },
];

export const LEGEND = [
  { label: "filled", tone: "bracket" },
  { label: "added from", tone: "letter" },
  { label: "writing now", tone: "accent" },
];

export const LAYOUT: PlanLayout = {
  canvas: "dp",
  panels: [{ id: "counts", views: ["paths", "cell"] }],
};
