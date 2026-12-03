/**
 * 102. Binary Tree Level Order Traversal - one approach, so no chip row.
 *
 * The third shape: a tree as the canvas and a queue in the rail. The panel shows
 * C#, and the measured run is the JavaScript in source.ts, mirrored line for line.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT, MAX_STEPS, buildTree, flatten, parseTree, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LEGEND, LAYOUT } from "./views";

export function buildPlan(tokens: Array<number | null> = parseTree(INPUT)): Plan {
  const input = "[" + tokens.map((t) => (t === null ? "null" : String(t))).join(", ") + "]";
  const root = buildTree(tokens);
  const { nodes, values, left, right, index } = flatten(root);

  const { trace } = runProgram({
    title: "102. Binary Tree Level Order",
    input,
    source: SOURCE,
    entry: ENTRY,
    args: [root],
    watch: WATCH,
    notes: NOTES,
    context: { values, left, right, order: nodes, index },
    format: (value) =>
      "[" + (value as number[][]).map((level) => "[" + level.join(", ") + "]").join(", ") + "]",
  });

  if (trace.steps.length > MAX_STEPS) {
    throw new Error(
      "That tree needs more than " + String(MAX_STEPS) + " steps. Try a smaller one.",
    );
  }

  return toPlan(trace, {
    id: "level-order-102",
    views: VIEWS,
    legend: LEGEND,
    legendLabel: "nodes",
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "bfs",
  label: "breadth first",
  summary: "A queue holds the frontier and each node is pushed once, so O(n) time and O(n) space.",
  build: (values) => buildPlan(parseTree(values.tree ?? "")),
  setup: (values) => {
    const root = buildTree(parseTree(values.tree ?? ""));
    const { nodes, values: nodeValues, left, right, index } = flatten(root);
    return {
      args: [root],
      context: { values: nodeValues, left, right, order: nodes, index },
      format: (value) =>
        "[" + (value as number[][]).map((level) => "[" + level.join(", ") + "]").join(", ") + "]",
    };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "level-order-102",
  label: "102 · Level Order",
  fields: [
    {
      name: "tree",
      label: "tree",
      hint: "level order, nulls allowed",
      value: INPUT,
      placeholder: "3, 9, 20, null, null, 15, 7",
      wide: true,
    },
  ],
  approaches: [approach],
  provenance,
  examples,
  defaultApproach: approach.id,
  randomValues,
  checkReference,
};
