import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The call stack is the canvas: each pending call to the two steps below sits on
 * top of the one that asked for it, so the depth of the walk is visible as the
 * stack grows and shrinks. The step being asked about is a scalar beside it.
 */
export const VIEWS: ViewSpec[] = [
  { kind: "stack", id: "stack", label: "call stack", source: "callStack" },
  { kind: "scalar", id: "step", label: "current step", source: "currentStep", emphasis: true },
  { kind: "scalar", id: "returns", label: "returns", source: "returned" },
];

export const LAYOUT: PlanLayout = {
  canvas: "stack",
  panels: [{ id: "reads", views: ["step", "returns"] }],
};
