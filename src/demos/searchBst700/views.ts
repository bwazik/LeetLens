import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The tree is the canvas; the panel carries the two numbers that decide the walk:
 * what is being looked for, and what it is being compared with right now.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "tree",
    id: "tree",
    label: "root",
    hint: "search tree",
    source: "values",
    leftSource: "left",
    rightSource: "right",
    statusSource: "states",
    rootSource: "rootIndex",
  },
  { kind: "scalar", id: "val", label: "searching for", source: "val", hint: "int", emphasis: true },
  { kind: "scalar", id: "at", label: "at", source: "at", hint: "int" },
];

export const LAYOUT: PlanLayout = {
  canvas: "tree",
  panels: [{ id: "scalars", views: ["val", "at"] }],
};
