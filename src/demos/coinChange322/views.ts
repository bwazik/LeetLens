import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The table of fewest coins is the canvas: one cell per amount from 0 up to the
 * target. The pointer marks the amount being filled, so the viewer sees each cell
 * wait on the smaller cells it is built from. The answer sits beside it as a scalar.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "table",
    label: "fewest coins per amount",
    source: "fewest",
    pointers: [{ name: "amount", indexSource: "amountNow" }],
  },
  { kind: "scalar", id: "answer", label: "answer", source: "answer", emphasis: true },
];

export const LAYOUT: PlanLayout = {
  canvas: "table",
  panels: [{ id: "result", views: ["answer"] }],
};
