import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The call stack is the canvas, because the stack is what recursion is: a frame
 * goes on when a call is made and comes off with a number for the frame below.
 * The memo sits beside it, and a call the memo answers is a beat where no frame
 * goes on at all - the row lights up instead, which is where the work that would
 * have been done twice shows.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "stack",
    id: "frames",
    label: "call stack",
    source: "frames",
    hint: "bottom to top",
  },
  {
    kind: "map",
    id: "memo",
    label: "memo",
    source: "memo",
    statesSource: "memoStates",
    hint: "Map",
  },
  { kind: "scalar", id: "answer", label: "fib(n)", source: "answer", hint: "int", emphasis: true },
  { kind: "scalar", id: "calls", label: "calls", source: "calls", hint: "made" },
];

export const LAYOUT: PlanLayout = {
  canvas: "frames",
  panels: [
    { id: "memo", views: ["memo"] },
    { id: "reads", views: ["answer", "calls"] },
  ],
};
