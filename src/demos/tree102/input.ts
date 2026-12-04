/**
 * Typed input for 102: a level-order row with nulls becomes a node graph, and the
 * graph becomes the parallel arrays the tree view draws.
 *
 * The row is read by `lib/treeInput`, the same reader 112 uses, so both pages take
 * LeetCode's compact form and refuse the same text with the same words.
 */
import { buildTree as buildNodes, parseTreeRow, type TreeNode } from "../../lib/treeInput";

export const INPUT = "[3, 9, 20, null, null, 15, 7]";

/** Caps that keep a typed tree drawable. */
export const MAX_NODES = 15;
export const MAX_STEPS = 60;
export const MAX_VALUE = 1000;

export type Node = TreeNode;

/** Validate and read a level-order row, before building anything. */
export function parseTree(raw: string): Array<number | null> {
  return parseTreeRow(raw, { limit: MAX_VALUE, cells: MAX_NODES });
}

/** Level order with nulls -> a node graph, or null for the empty tree. */
export function buildTree(tokens: Array<number | null>): Node | null {
  return buildNodes(tokens);
}

/** Parallel arrays the tree view draws: values, children and the node index. */
export function flatten(root: Node | null) {
  const nodes: Node[] = [];
  const visit = (node: Node | null) => {
    if (!node) return;
    nodes.push(node);
    visit(node.left);
    visit(node.right);
  };
  visit(root);
  const index = new Map<Node, number>();
  nodes.forEach((node, i) => index.set(node, i));
  return {
    nodes,
    values: nodes.map((node) => node.value),
    left: nodes.map((node) => (node.left ? (index.get(node.left) ?? -1) : -1)),
    right: nodes.map((node) => (node.right ? (index.get(node.right) ?? -1) : -1)),
    index,
  };
}

/**
 * A valid random tree: one to eight nodes, no nulls, so the level-order array
 * is always well formed and inside the node cap.
 */
export function randomValues(random: () => number): Record<string, string> {
  const count = 1 + Math.floor(random() * 8);
  const parts: string[] = [];
  for (let i = 0; i < count; i += 1) parts.push(String(Math.floor(random() * 20)));
  return { tree: parts.join(", ") };
}
