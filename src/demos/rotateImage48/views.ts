import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The matrix is the canvas: same cells, same array, from the first beat to the
 * last. The arcs are the beat - four cells trading values - and the panel counts
 * the swaps and names the ring.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "grid",
    id: "m",
    label: "matrix",
    hint: "no cell moves to a new array",
    source: "values",
    columnsSource: "cols",
    statesSource: "states",
    pairsSource: "pairs",
  },
  {
    kind: "scalar",
    id: "swaps",
    label: "swaps",
    source: "swaps",
    hint: "4 cells each",
    emphasis: true,
  },
  { kind: "scalar", id: "ring", label: "ring", source: "ring", hint: "outer first" },
];

export const LEGEND = [
  { label: "untouched", tone: "bracket" },
  { label: "in place", tone: "letter" },
  { label: "trading", tone: "accent" },
];

export const LAYOUT: PlanLayout = {
  canvas: "m",
  panels: [{ id: "counts", views: ["swaps", "ring"] }],
};
