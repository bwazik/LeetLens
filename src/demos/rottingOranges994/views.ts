import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The grid is the canvas: empty cells are holes, fresh oranges are filled, rotten
 * ones are tinted, and the ones that will spread next minute are lit. The queue is
 * the BFS itself, so it gets its own panel rather than a count.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "grid",
    id: "grid",
    label: "oranges",
    hint: "one beat is one minute; rot spreads to every neighbour at once",
    source: "values",
    columnsSource: "cols",
    statesSource: "states",
  },
  {
    kind: "queue",
    id: "queue",
    label: "queue",
    source: "queueItems",
    idsSource: "queueIds",
    hint: "spreads next",
  },
  {
    kind: "scalar",
    id: "minutes",
    label: "minute",
    source: "minutes",
    hint: "elapsed",
    emphasis: true,
  },
  { kind: "scalar", id: "fresh", label: "fresh", source: "fresh", hint: "left" },
];

export const LEGEND = [
  { label: "fresh", tone: "bracket" },
  { label: "rotten", tone: "letter" },
  { label: "spreads next", tone: "accent" },
];

export const LAYOUT: PlanLayout = {
  canvas: "grid",
  panels: [
    { id: "queue", views: ["queue"] },
    { id: "counts", views: ["minutes", "fresh"] },
  ],
};
