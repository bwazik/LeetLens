import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * Two stacks side by side, because the second one is the whole idea: every push
 * puts a value on both, and the top of the second stack is the answer to min()
 * without looking at anything else.
 */
export const VIEWS: ViewSpec[] = [
  { kind: "stack", id: "items", label: "values", source: "items", hint: "bottom to top" },
  { kind: "stack", id: "mins", label: "minimums so far", source: "mins" },
  { kind: "scalar", id: "min", label: "min", source: "min", emphasis: true },
  { kind: "array", id: "answers", label: "answers", source: "answers" },
];

export const LAYOUT: PlanLayout = {
  canvas: "items",
  panels: [
    { id: "mins-panel", views: ["mins", "min"] },
    { id: "answers-panel", views: ["answers"] },
  ],
};
