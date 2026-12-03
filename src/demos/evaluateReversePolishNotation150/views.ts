import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The stack stays on the canvas for stack-scan: operands go on, a pair comes off
 * and the result goes back on. The token row sits in a panel beside it so the
 * reader can see which token is being read.
 */
export const VIEWS: ViewSpec[] = [
  { kind: "stack", id: "stack", label: "stack", source: "stackItems" },
  {
    kind: "array",
    id: "tokens",
    label: "tokens",
    source: "tokenCells",
    tonesSource: "tokenTones",
    pointers: [{ name: "next", indexSource: "nextIndex" }],
  },
];

export const LAYOUT: PlanLayout = {
  canvas: "stack",
  panels: [{ id: "row", views: ["tokens"] }],
};

/**
 * For in-place-cells the token row is the canvas: the write pointer marks where the
 * next result lands, so the list itself is the stack and no extra list is needed.
 */
export const CELLS_VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "cells",
    label: "tokens, reused as the stack",
    source: "cells",
    tonesSource: "cellTones",
    pointers: [
      { name: "write", indexSource: "writeAt" },
      { name: "read", indexSource: "readAt" },
    ],
  },
  { kind: "scalar", id: "depth", label: "depth", source: "depth" },
  { kind: "scalar", id: "result", label: "result", source: "resultValue", emphasis: true },
];

export const CELLS_LAYOUT: PlanLayout = {
  canvas: "cells",
  panels: [{ id: "reads", views: ["depth", "result"] }],
};
