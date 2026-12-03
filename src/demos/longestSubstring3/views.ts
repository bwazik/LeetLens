import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The string is the canvas with a pointer on each edge of the window: the window
 * is the only part that counts, and the cells the left edge has slid past are
 * faded so the shrinking is visible.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "s",
    label: "s",
    source: "chars",
    tonesSource: "tones",
    pointers: [
      { name: "l", indexSource: "pl" },
      { name: "r", indexSource: "pr" },
    ],
  },
  { kind: "map", id: "seen", label: "last seen", source: "seen", hint: "character to index" },
  { kind: "scalar", id: "best", label: "best", source: "best", hint: "length", emphasis: true },
  { kind: "scalar", id: "window", label: "window", source: "window", hint: "length" },
];

export const LEGEND = [
  { label: "in the window", tone: "letter" },
  { label: "slid past", tone: "out" },
];

export const LAYOUT: PlanLayout = {
  canvas: "s",
  panels: [
    { id: "map", views: ["seen"] },
    { id: "reads", views: ["best", "window"] },
  ],
};
