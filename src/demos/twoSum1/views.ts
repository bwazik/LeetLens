import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The map is the canvas's companion, not a footnote: it gets its own panel, and
 * the two scalars sit together under it. One canvas, two panels - the same shell
 * every other problem uses.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "nums",
    label: "nums",
    source: "nums",
    pointers: [{ name: "i", indexSource: "i" }],
  },
  {
    kind: "map",
    id: "seen",
    label: "seen",
    source: "seen",
    statesSource: "states",
    hint: "Map",
  },
  { kind: "scalar", id: "need", label: "need", source: "need", hint: "int", emphasis: true },
  { kind: "scalar", id: "answer", label: "answer", source: "answer", hint: "int[]" },
];

export const LAYOUT: PlanLayout = {
  canvas: "nums",
  panels: [
    { id: "map", views: ["seen"] },
    { id: "scalars", views: ["need", "answer"] },
  ],
};
