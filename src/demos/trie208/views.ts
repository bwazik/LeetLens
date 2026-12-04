import type { PlanLayout, ViewSpec } from "../../lib/plan";

/**
 * The trie is the canvas: one node per character, the path lit from the root down,
 * and a ring under every node where a word ends. The panel carries the word being
 * spelled, the question being asked, and what it answered.
 */
export const VIEWS: ViewSpec[] = [
  {
    kind: "trie",
    id: "t",
    label: "trie",
    hint: "read the word down from the root",
    source: "chars",
    parentSource: "parents",
    endsSource: "ends",
    statesSource: "states",
  },
  { kind: "scalar", id: "word", label: "word", source: "word", hint: "letters" },
  { kind: "scalar", id: "asked", label: "asked", source: "asked", hint: "search or startsWith" },
  { kind: "scalar", id: "answer", label: "answer", source: "answer", hint: "query" },
];

export const LAYOUT: PlanLayout = {
  canvas: "t",
  panels: [{ id: "reads", views: ["word", "asked", "answer"] }],
};
