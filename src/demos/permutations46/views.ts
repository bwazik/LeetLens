import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The path is the canvas: the arrangement being built, one slot per cell. A cell
 * that kept its number from the arrangement before it is in the letter tone, and
 * the cells the backtrack rewrote are in the accent - so the taking back is
 * something the picture shows rather than something the note claims. The
 * arrangements found so far are the panel, keyed by the order they were found in,
 * so a row appearing is a whole arrangement finished.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "path",
    label: "path",
    source: "path",
    tonesSource: "tones",
  },
  {
    kind: "map",
    id: "found",
    label: "found",
    source: "found",
    statesSource: "mapStates",
    hint: "in order",
  },
  {
    kind: "scalar",
    id: "count",
    label: "arrangements",
    source: "count",
    hint: "found",
    emphasis: true,
  },
];

export const LEGEND = [
  { label: "already chosen", tone: "letter" },
  { label: "chosen now, or complete", tone: "accent" },
];

export const LAYOUT: PlanLayout = {
  canvas: "path",
  panels: [
    { id: "found", views: ["found"] },
    { id: "reads", views: ["count"] },
  ],
};
