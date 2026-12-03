/**
 * 509. Fibonacci Number - one approach, so no chip row.
 *
 * No new view: the tree is 102's tree and the memo is 1's map, and together they
 * are the whole idea. The tree is drawn as if nothing were remembered, so every
 * call the memo answers is a subtree the walk visibly turns away from.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_TEXT, parseText, randomValues } from "./input";
import { buildCalls } from "./calls";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";
import { formatText as format } from "../../lib/format";

function contextOf(n: number) {
  const tree = buildCalls(n);
  return {
    nodes: tree.values.length,
    stackAt: tree.stackAt,
    callerOf: tree.callerOf,
    needsOf: tree.needsOf,
  };
}

export function buildPlan(nText: string = INPUT_TEXT): Plan {
  const n = parseText(nText);

  const { trace } = runProgram({
    title: "509. Fibonacci Number",
    input: "n = " + String(n),
    source: SOURCE,
    entry: ENTRY,
    args: [n],
    watch: WATCH,
    notes: NOTES,
    context: contextOf(n),
    format,
  });

  return toPlan(trace, {
    id: "fibonacci-509",
    views: VIEWS,
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "memo",
  label: "recursion with a memo",
  summary:
    "The textbook recursion, with each answer written down the first time: O(n) calls instead of O(2^n).",
  build: (values) => buildPlan(values.n ?? ""),
  setup: (values) => {
    const n = parseText(values.n ?? "");
    return { args: [n], context: contextOf(n), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "fibonacci-509",
  label: "509 · Fibonacci Number",
  fields: [
    {
      name: "n",
      label: "n",
      hint: "2 to 4",
      value: INPUT_TEXT,
      placeholder: "4",
    },
  ],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
