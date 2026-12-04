import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The digits of the number are the canvas, and the digits of rev are built up in a
 * row beside them. The two rows meeting is the answer: when the loop stops, what is
 * left of x and what was built out of its tail are the same digits.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "digits",
    label: "digits of x",
    source: "digits",
    tonesSource: "tones",
    pointers: [{ name: "peel", indexSource: "peelAt" }],
  },
  { kind: "array", id: "built", label: "rev, built from the tail", source: "built" },
  { kind: "scalar", id: "rev", label: "rev", source: "rev", emphasis: true },
  { kind: "scalar", id: "palindrome", label: "palindrome", source: "palindrome", hint: "bool" },
];

export const LAYOUT: PlanLayout = {
  canvas: "digits",
  panels: [{ id: "built-panel", views: ["built", "rev", "palindrome"] }],
};
