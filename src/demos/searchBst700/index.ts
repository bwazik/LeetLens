/**
 * 700. Search in a Binary Search Tree - one approach, so no chip row.
 *
 * The tree drawing already exists for 102; what is new is the pruned state: the
 * subtree the walk turns away from fades, because that is the reason a search tree
 * exists.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import {
  INPUT_VALUES,
  INPUT_TARGET,
  buildTree,
  flatten,
  parseValues,
  parseTarget,
  randomValues,
} from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";

type AnyNode = { value: number; left: unknown; right: unknown } | null;

function inOrder(value: unknown): string {
  const out: number[] = [];
  const walk = (node: AnyNode) => {
    if (!node) return;
    walk(node.left as AnyNode);
    out.push(node.value);
    walk(node.right as AnyNode);
  };
  walk(value as AnyNode);
  return "[" + out.join(", ") + "]";
}

export function buildPlan(values: number[] = INPUT_VALUES, target: number = INPUT_TARGET): Plan {
  const input = "[" + values.join(", ") + "], search " + String(target);
  const root = buildTree(values);
  const { values: nodeValues, left, right, index } = flatten(root);

  const { trace } = runProgram({
    title: "700. Search in a Binary Search Tree",
    input,
    source: SOURCE,
    entry: ENTRY,
    args: [root, target],
    watch: WATCH,
    notes: NOTES,
    context: { values: nodeValues, left, right, index, rootIndex: index.get(root) ?? 0 },
    format: inOrder,
  });

  return toPlan(trace, {
    id: "search-in-a-bst-700",
    views: VIEWS,
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "walk",
  label: "one comparison per node",
  summary:
    "At every node one comparison says which side to take, so half the tree is dropped at each step: O(height).",
  build: (values) => buildPlan(parseValues(values.values ?? ""), parseTarget(values.target ?? "")),
  setup: (values) => ({
    args: [buildTree(parseValues(values.values ?? "")), parseTarget(values.target ?? "")],
    format: inOrder,
  }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "search-in-a-bst-700",
  label: "700 · Search in a BST",
  fields: [
    {
      name: "values",
      label: "values",
      hint: "int[]",
      value: INPUT_VALUES.join(", "),
      placeholder: "8, 4, 12",
      wide: true,
    },
    {
      name: "target",
      label: "search for",
      hint: "int",
      value: String(INPUT_TARGET),
      placeholder: "6",
    },
  ],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
