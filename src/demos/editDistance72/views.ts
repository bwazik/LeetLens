import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The table is the canvas. Each cell holds the fewest edits that turn a prefix of
 * word1 into a prefix of word2, so the bottom-right cell is the answer. The answer
 * sits in its own panel, emphasised, so the final number stands out.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "grid",
    id: "table",
    label: "edit table",
    source: "table",
    columnsSource: "table",
    statesSource: "table",
  },
  { kind: "scalar", id: "answer", label: "answer", source: "answer", emphasis: true },
];

export const LAYOUT: PlanLayout = {
  canvas: "table",
  panels: [{ id: "result", views: ["answer"] }],
};
