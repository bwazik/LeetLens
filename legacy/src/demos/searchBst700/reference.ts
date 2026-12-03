/**
 * The answer 700 should produce, worked out by walking the tree with the same
 * comparison rule and collecting the subtree it lands on.
 */
import { buildTree, parseValues, parseTarget, type Node } from "./input";

function find(root: Node | null, value: number): Node | null {
  let node = root;
  while (node) {
    if (value === node.value) return node;
    node = value < node.value ? node.left : node.right;
  }
  return null;
}

function inOrder(node: Node | null, out: number[]): number[] {
  if (!node) return out;
  inOrder(node.left, out);
  out.push(node.value);
  inOrder(node.right, out);
  return out;
}

export function expectedSubtree(values: number[], target: number): number[] {
  return inOrder(find(buildTree(values), target), []);
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const numbers = parseValues(values.values ?? "");
  const target = parseTarget(values.target ?? "");
  const expected = "[" + expectedSubtree(numbers, target).join(", ") + "]";
  const said = result.replace(/\s+/g, " ").trim();
  if (said !== expected) {
    return "said " + said + ", but the tree says " + expected;
  }
  return null;
}
