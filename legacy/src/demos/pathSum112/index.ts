/**
 * 112. Path Sum - one approach, so no chip row.
 *
 * Recursion, so it gets the 509 treatment: the call stack is the canvas, and every
 * return names the value it hands back, the frame it lands in and what that frame
 * still needs. The tree is not drawn beside the stack.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_TARGET, INPUT_TREE, parseTarget, parseTree, randomValues, showTree } from "./input";
import { buildWalk } from "./walk";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";
import { formatText as format } from "../../lib/format";

interface Node {
  value: number;
  left: Node | null;
  right: Node | null;
}

/** The tree the source walks, built from the row the fields hold. */
function treeOf(values: Array<number | null>): Node | null {
  const node = (index: number): Node | null => {
    if (index >= values.length) return null;
    const value = values[index];
    if (value === null) return null;
    return { value, left: node(2 * index + 1), right: node(2 * index + 2) };
  };
  return node(0);
}

function contextOf(values: Array<number | null>, target: number) {
  const walk = buildWalk(values, target);
  return {
    cells: walk.values.length,
    answer: walk.answer,
    values: walk.values,
    childLeft: walk.left,
    childRight: walk.right,
    rootIndex: walk.root,
    statusAt: walk.statusAt,
    stackAt: walk.stackAt,
    callerOf: walk.callerOf,
    needsOf: walk.needsOf,
    valueAt: walk.valueAt,
    pathAt: walk.pathAt,
    remainingAt: walk.remainingAt,
    afterAt: walk.afterAt,
    labelAt: walk.labelAt,
  };
}

export function buildPlan(treeText: string = INPUT_TREE, targetText: string = INPUT_TARGET): Plan {
  const values = parseTree(treeText);
  const target = parseTarget(targetText);

  const { trace } = runProgram({
    title: "112. Path Sum",
    input: showTree(values) + " → " + String(target),
    source: SOURCE,
    entry: ENTRY,
    args: [treeOf(values), target],
    watch: WATCH,
    notes: NOTES,
    context: contextOf(values, target),
    format,
  });

  return toPlan(trace, {
    id: "path-sum-112",
    views: VIEWS,
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "carry",
  label: "carry what is left",
  summary:
    "Each call is handed what is still needed and hands back a boolean: a leaf answers outright, and the answer climbs back up one frame at a time. O(n).",
  build: (values) => buildPlan(values.tree ?? "", values.target ?? ""),
  setup: (values) => {
    const tree = parseTree(values.tree ?? "");
    const target = parseTarget(values.target ?? "");
    return { args: [treeOf(tree), target], context: contextOf(tree, target), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "path-sum-112",
  label: "112 · Path Sum",
  fields: [
    {
      name: "tree",
      label: "tree",
      hint: "level order, # for missing",
      value: INPUT_TREE,
      placeholder: "5,4,8,11,#,#,#,7,2",
      wide: true,
    },
    { name: "target", label: "target", hint: "int", value: INPUT_TARGET, placeholder: "22" },
  ],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
