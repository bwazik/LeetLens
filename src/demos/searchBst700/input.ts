/** Typed input for 700: the values to insert and the value to search for. */

import { wholeNumber } from "../../lib/input";
export const INPUT_VALUES = [8, 4, 12, 2, 6, 10, 14];
export const INPUT_TARGET = 6;

/** Caps that keep a typed tree drawable. */
export const MAX_VALUES = 12;

/** The problem's own bounds: 1 <= Node.val <= 10^7, and the value searched for is one too. */
export const MIN_VALUE = 1;
export const MAX_VALUE = 10000000;

/** "8, 4, 12" or "[8, 4, 12]" -> values, in the order they are inserted. */
export function parseValues(raw: string): number[] {
  const text = raw.trim().replace(/^\[/, "").replace(/\]$/, "");
  const parts = text.split(/[,\s]+/).filter(Boolean);
  if (parts.length === 0) throw new Error("Type at least one value, like 8, 4, 12.");
  if (parts.length > MAX_VALUES) {
    throw new Error(
      "That is " + String(parts.length) + " values; the limit is " + String(MAX_VALUES) + ".",
    );
  }
  const values = parts.map((part) => wholeNumber(part, "values", MAX_VALUE, MIN_VALUE));
  if (new Set(values).size !== values.length) {
    throw new Error("The values have to be distinct: a search tree holds each value once.");
  }
  return values;
}

export function parseTarget(raw: string): number {
  const text = raw.trim();
  if (text.length === 0) throw new Error("Type a value to search for, like 6.");
  return wholeNumber(text, "the value", MAX_VALUE, MIN_VALUE);
}

export interface Node {
  value: number;
  left: Node | null;
  right: Node | null;
}

/** A real search tree: every value is inserted the way the problem promises. */
export function buildTree(values: number[]): Node {
  const root: Node = { value: values[0], left: null, right: null };
  for (let i = 1; i < values.length; i += 1) {
    const value = values[i];
    let node = root;
    while (true) {
      if (value < node.value) {
        if (!node.left) {
          node.left = { value, left: null, right: null };
          break;
        }
        node = node.left;
      } else {
        if (!node.right) {
          node.right = { value, left: null, right: null };
          break;
        }
        node = node.right;
      }
    }
  }
  return root;
}

/** The tree as flat arrays, plus the map from a node to its index. */
export function flatten(root: Node) {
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

/** A valid random input: three to eight distinct values and a target, hit or miss. */
export function randomValues(random: () => number): Record<string, string> {
  const count = 3 + Math.floor(random() * 6);
  const pool = new Set<number>();
  while (pool.size < count) pool.add(1 + Math.floor(random() * 40));
  const values = [...pool];
  const target =
    random() < 0.7 ? values[Math.floor(random() * values.length)] : 41 + Math.floor(random() * 9);
  return { values: values.join(", "), target: String(target) };
}
