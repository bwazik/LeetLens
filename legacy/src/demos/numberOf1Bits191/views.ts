import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The row of bits is the canvas. A 1 stands out and a 0 stays faint, so what the
 * two approaches do to the same number is visible side by side: clearing punches
 * the 1s out where they stand, shifting slides the whole row right.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "bits",
    label: "bits of n",
    source: "bits",
    tonesSource: "tones",
    pointers: [{ name: "bit", indexSource: "bitAt" }],
  },
  { kind: "scalar", id: "n", label: "n", source: "nValue" },
  { kind: "scalar", id: "count", label: "count", source: "count", emphasis: true },
];

export const LAYOUT: PlanLayout = {
  canvas: "bits",
  panels: [{ id: "reads", views: ["n", "count"] }],
};
