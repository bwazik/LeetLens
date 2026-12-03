import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The row is the canvas. Two pointers walk it: the cell being read, and the
 * furthest cell the walk can count on reaching. The gap between "within reach"
 * and "out of reach" is the whole greedy, so the tones carry it.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "nums",
    label: "jumps",
    source: "nums",
    tonesSource: "tones",
    pointers: [
      { name: "i", indexSource: "at" },
      { name: "reach", indexSource: "reachAt" },
    ],
  },
  {
    kind: "scalar",
    id: "reach",
    label: "reach",
    source: "reach",
    hint: "furthest reach",
    emphasis: true,
  },
  { kind: "scalar", id: "at", label: "at", source: "atText", hint: "reading index" },
];

export const LEGEND = [
  { label: "within reach", tone: "letter" },
  { label: "out of reach", tone: "bracket" },
  { label: "jumped past", tone: "out" },
];

export const LAYOUT: PlanLayout = {
  canvas: "nums",
  panels: [{ id: "counts", views: ["reach", "at"] }],
};
