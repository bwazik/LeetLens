import type { PlanLayout, ViewSpec } from "../../lib/plan";

/** Written by the pipeline from the proposal's declared views; the model does not edit it. */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "heights",
    label: "Heights",
    source: "height",
    pointers: [
      { name: "left", indexSource: "left" },
      { name: "right", indexSource: "right" },
    ],
  },
  { kind: "scalar", id: "maxArea", label: "Max Area", source: "maxArea" },
];

export const LAYOUT: PlanLayout = {
  canvas: "heights",
  panels: [{ id: "rail", views: ["maxArea"] }],
};
