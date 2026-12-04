import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The input tree is the canvas, with the node being visited lit and the frames
 * still on the stack tinted, so where the walk is standing is visible on the thing
 * it is walking. The call stack sits in its own panel: the descent and the unwind
 * are the frames, and the tree alone would not show what is waiting to be
 * finished.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "tree",
    id: "input",
    label: "the tree",
    hint: "the node being visited is lit; frames still on the stack are tinted",
    source: "values",
    leftSource: "childLeft",
    rightSource: "childRight",
    statusSource: "statuses",
    rootSource: "rootIndex",
  },
  {
    kind: "stack",
    id: "frames",
    label: "call stack",
    source: "frames",
    hint: "bottom to top",
  },
  {
    kind: "scalar",
    id: "answer",
    label: "answer",
    source: "answer",
    hint: "bool",
    emphasis: true,
  },
  { kind: "scalar", id: "value", label: "hands back", source: "value", hint: "bool" },
  { kind: "scalar", id: "calls", label: "calls", source: "calls", hint: "made" },
];

export const LAYOUT: PlanLayout = {
  canvas: "input",
  panels: [
    { id: "stack", views: ["frames"] },
    { id: "reads", views: ["answer", "value", "calls"] },
  ],
};
