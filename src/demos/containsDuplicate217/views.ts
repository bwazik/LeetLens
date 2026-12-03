import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The set is what this problem is about, so it gets its own panel and is declared
 * as a set: one column, the header `member`. The array with the pointer is the
 * canvas; `at` and `answer` share the second panel.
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
    shape: "set",
    hint: "Set",
  },
  { kind: "scalar", id: "at", label: "value", source: "at", hint: "int", emphasis: true },
  { kind: "scalar", id: "answer", label: "answer", source: "answer", hint: "bool" },
];

export const LAYOUT: PlanLayout = {
  canvas: "nums",
  panels: [
    { id: "set", views: ["seen"] },
    { id: "scalars", views: ["at", "answer"] },
  ],
};
