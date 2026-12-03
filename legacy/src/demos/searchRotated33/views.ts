import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The array is the canvas, with lo, mid and hi on it. The half that is still in
 * order carries the letter tone and the discarded cells fade, so the rotation is
 * something the picture says rather than the note.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "n",
    label: "nums",
    source: "nums",
    tonesSource: "tones",
    pointers: [
      { name: "lo", indexSource: "lo" },
      { name: "mid", indexSource: "pmid" },
      { name: "hi", indexSource: "hi" },
    ],
  },
  { kind: "scalar", id: "target", label: "target", source: "target" },
  { kind: "scalar", id: "answer", label: "index", source: "answer", emphasis: true },
];

export const LEGEND = [
  { label: "still in order", tone: "letter" },
  { label: "read now", tone: "accent" },
  { label: "discarded", tone: "out" },
];

export const LAYOUT: PlanLayout = {
  canvas: "n",
  panels: [{ id: "reads", views: ["target", "answer"] }],
};
