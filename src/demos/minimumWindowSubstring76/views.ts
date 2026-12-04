import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The text is the canvas: one cell per letter, with the two window ends drawn as
 * pointers so the viewer sees the slice the walk is holding. The rail shows what
 * the window still needs and the shortest window found so far.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "letters",
    label: "letters of text",
    source: "letters",
    pointers: [
      { name: "left", indexSource: "left" },
      { name: "right", indexSource: "right" },
    ],
  },
  { kind: "map", id: "need", label: "still needed", source: "need" },
  { kind: "scalar", id: "window", label: "window now", source: "window" },
  { kind: "scalar", id: "best", label: "best window", source: "best", emphasis: true },
];

export const LAYOUT: PlanLayout = {
  canvas: "letters",
  panels: [{ id: "rail", views: ["need", "window", "best"] }],
};
