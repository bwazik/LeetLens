import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The row of answers is the canvas for both approaches. Each cell holds the wait
 * for one day, and a cell that is still 0 (no warmer day found yet) stays faint,
 * so the two approaches can be compared on the same row: the scan fills cells one
 * day at a time, the stack fills them as each warmer day arrives.
 *
 * The scan only needs the day it is working on. The stack also needs the row it is
 * reading and the days still waiting, so it draws those beside it.
 */

/** Approach one, scan: the answer row, and the day being read. */
export const SCAN_VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "waits",
    label: "answer",
    source: "waits",
    tonesSource: "tones",
    pointers: [{ name: "day", indexSource: "dayAt" }],
  },
  {
    kind: "array",
    id: "temps",
    label: "temperatures",
    source: "temps",
    pointers: [
      { name: "day", indexSource: "dayAt" },
      { name: "look", indexSource: "lookAt" },
      { name: "no warmer", indexSource: "noneAt" },
    ],
  },
  { kind: "scalar", id: "today", label: "temperature today", source: "todayTemp", emphasis: true },
];

export const SCAN_LAYOUT: PlanLayout = {
  canvas: "waits",
  panels: [
    { id: "input", views: ["temps"] },
    { id: "reads", views: ["today"] },
  ],
};

/**
 * Approach two, stack: the same answer row, plus the temperatures being read and
 * the stack of days still waiting. The stack is drawn bottom to top, so the day on
 * top is the first one a warmer day resolves.
 */
export const STACK_VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "waits",
    label: "answer",
    source: "waits",
    tonesSource: "tones",
    pointers: [{ name: "day", indexSource: "dayAt" }],
  },
  {
    kind: "array",
    id: "temps",
    label: "temperatures",
    source: "temps",
    pointers: [{ name: "day", indexSource: "dayAt" }],
  },
  {
    kind: "stack",
    id: "waiting",
    label: "days still waiting",
    source: "waiting",
    hint: "day numbers",
  },
];

export const STACK_LAYOUT: PlanLayout = {
  canvas: "waits",
  panels: [
    { id: "input", views: ["temps"] },
    { id: "stack", views: ["waiting"] },
  ],
};
