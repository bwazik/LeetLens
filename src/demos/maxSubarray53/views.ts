import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The array is the canvas. The segment being solved is the part that is not
 * faded, its two halves carry different tones so the split is visible, and at a
 * cross beat the run that crosses the middle is the accent.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "n",
    label: "nums",
    source: "nums",
    tonesSource: "tones",
  },
  { kind: "scalar", id: "at", label: "segment", source: "at", hint: "solving" },
  {
    kind: "scalar",
    id: "answer",
    label: "answer",
    source: "answer",
    hint: "best run",
    emphasis: true,
  },
];

export const LEGEND = [
  { label: "left half", tone: "letter" },
  { label: "right half", tone: "bracket" },
  { label: "crossing the middle", tone: "accent" },
  { label: "another segment", tone: "out" },
];

export const LAYOUT: PlanLayout = {
  canvas: "n",
  panels: [{ id: "reads", views: ["at", "answer"] }],
};
