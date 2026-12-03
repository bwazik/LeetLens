import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The array is the canvas, with the two runs being merged picked out by tone and
 * lo, mid and hi marking where each run starts. The scratch array sits below it,
 * so the merge is visible as a second picture being filled in rather than the
 * first one quietly changing.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "n",
    label: "nums",
    source: "nums",
    tonesSource: "tones",
    pointers: [
      { name: "lo", indexSource: "pl" },
      { name: "mid", indexSource: "pm" },
      { name: "hi", indexSource: "ph" },
    ],
  },
  { kind: "array", id: "b", label: "scratch", source: "buffer", tonesSource: "buftones" },
  { kind: "scalar", id: "width", label: "run length", source: "width", hint: "cells" },
  { kind: "scalar", id: "merges", label: "merges", source: "merges", emphasis: true },
];

export const LEGEND = [
  { label: "left run", tone: "letter" },
  { label: "right run", tone: "bracket" },
  { label: "not this merge", tone: "out" },
];

export const LAYOUT: PlanLayout = {
  canvas: "n",
  panels: [
    { id: "scratch", views: ["b"] },
    { id: "reads", views: ["width", "merges"] },
  ],
};
