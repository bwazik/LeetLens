/**
 * Typed input for 102: a level-order array with nulls becomes a node graph, and
 * the graph becomes the parallel arrays the tree view draws.
 */
export const INPUT = "[3, 9, 20, null, null, 15, 7]";

/** Caps that keep a typed tree drawable. */
export const MAX_NODES = 15;
export const MAX_STEPS = 60;
export const MAX_VALUE = 1000;

export interface Node {
  value: number;
  left: Node | null;
  right: Node | null;
}

/** Validate and read a level-order array with nulls, before building anything. */
export function parseTree(raw: string): Array<number | null> {
  const text = raw.trim().replace(/^\[/, "").replace(/\]$/, "");
  const parts = text.split(/[,\s]+/).filter(Boolean);
  // An empty array is a legal tree: the problem allows zero nodes, and the
  // answer is an empty list.
  if (parts.length === 0) return [];
  if (parts.length > MAX_NODES) {
    throw new Error(
      "That is " + String(parts.length) + " values; the limit is " + String(MAX_NODES) + ".",
    );
  }
  const tokens = parts.map((part) => {
    if (/^(null|none|#)$/i.test(part)) return null;
    if (!/^-?\d+$/.test(part)) throw new Error('"' + part + '" is not a whole number or null.');
    const value = Number(part);
    if (Math.abs(value) > MAX_VALUE) {
      throw new Error(
        "Keep values between -" + String(MAX_VALUE) + " and " + String(MAX_VALUE) + ".",
      );
    }
    return value;
  });
  // A lone null is the empty tree, which LeetCode writes as [].
  if (tokens[0] === null) {
    if (tokens.length === 1) return [];
    throw new Error("The first value is the root, so it cannot be null.");
  }
  return tokens;
}

/** Level order with nulls -> a node graph, or null for the empty tree. */
export function buildTree(tokens: Array<number | null>): Node | null {
  if (tokens.length === 0) return null;
  const root: Node = { value: tokens[0] as number, left: null, right: null };
  const parents: Node[] = [root];
  let p = 0;
  let i = 1;
  while (i < tokens.length) {
    if (p >= parents.length) {
      throw new Error("Too many values for this shape: a node would have no parent.");
    }
    const parent = parents[p];
    p++;
    const leftValue = tokens[i];
    i++;
    if (leftValue !== null && leftValue !== undefined) {
      const child: Node = { value: leftValue, left: null, right: null };
      parent.left = child;
      parents.push(child);
    }
    if (i < tokens.length) {
      const rightValue = tokens[i];
      i++;
      if (rightValue !== null && rightValue !== undefined) {
        const child: Node = { value: rightValue, left: null, right: null };
        parent.right = child;
        parents.push(child);
      }
    }
  }
  return root;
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
