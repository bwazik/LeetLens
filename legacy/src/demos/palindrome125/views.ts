import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The string is the canvas, with a pointer at each end. A cell behind the left
 * pointer or ahead of the right one has already been checked, a cell that is not
 * a letter or digit is not part of the word, and the two cells under the
 * pointers are the pair being compared.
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
  { kind: "scalar", id: "at", label: "l, r", source: "at", hint: "indices" },
  { kind: "scalar", id: "verdict", label: "palindrome", source: "verdict", emphasis: true },
];

export const LEGEND = [
  { label: "checked", tone: "letter" },
  { label: "not a letter", tone: "out" },
  { label: "comparing", tone: "accent" },
];

export const LAYOUT: PlanLayout = {
  canvas: "s",
  panels: [{ id: "reads", views: ["at", "verdict"] }],
};
