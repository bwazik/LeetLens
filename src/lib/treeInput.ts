/**
 * Reading a binary tree typed as one row.
 *
 * Every page that takes a tree reads it here, so the same text is accepted or
 * refused the same way on all of them. The row is LeetCode's own compact level
 * order: each level left to right, `null` where a child is missing, and a missing
 * child's own children are simply not listed. So `1,null,2,null,3` is root 1, a
 * right child 2, and a right grandchild 3 - not a heap, where the same row would
 * put the 3 under the 2's right slot at index 6.
 *
 * The walk pages draw nodes by their position in a heap row, so `toHeapRow` turns
 * the tree back into one: present nodes only, children at 2i+1 and 2i+2, and null
 * everywhere a node is missing.
 */

export interface TreeNode {
  value: number;
  left: TreeNode | null;
  right: TreeNode | null;
}

export interface TreeLimits {
  /** Largest |value| one node may hold. */
  limit: number;
  /** Most cells one row may name. */
  cells: number;
}

/** A cell that stands for a missing child. An empty cell counts too: "1,,2". */
const MISSING = /^(#|null|none)$/i;

/**
 * A typed row -> one entry per cell, null where the cell is missing.
 *
 * Empty input, "[]" and a lone "null" are all the empty tree: the problem allows
 * zero nodes and the answer is drawn on an empty picture.
 */
export function parseTreeRow(raw: string, limits: TreeLimits): Array<number | null> {
  const text = raw.trim();
  const bare = text.replace(/^\[/, "").replace(/\]$/, "").trim();
  if (bare.length === 0) return [];
  const cells = bare
    .split(",")
    .flatMap((cell) => cell.trim().split(/\s+/))
    .map((cell) => cell.trim());
  if (cells.length === 1 && (cells[0] === "" || MISSING.test(cells[0]))) return [];
  if (cells.length > limits.cells) {
    throw new Error("That is " + String(cells.length) + " cells; the limit is " + String(limits.cells) + ".");
  }
  const tokens = cells.map((cell) => {
    if (cell === "" || MISSING.test(cell)) return null;
    if (!/^-?\d+$/.test(cell)) {
      throw new Error('"' + cell + '" is not a whole number, or null for a missing child.');
    }
    const value = Number(cell);
    if (Math.abs(value) > limits.limit) {
      throw new Error(
        "Keep values between -" + String(limits.limit) + " and " + String(limits.limit) + ".",
      );
    }
    return value;
  });
  if (tokens[0] === null) {
    throw new Error("The first cell is the root, so it cannot be missing.");
  }
  return tokens;
}

/**
 * A row of cells -> the tree they describe.
 *
 * The queue holds the nodes still owed children, in the order the row listed them:
 * a null child is skipped and never joins the queue, which is exactly what makes a
 * missing child's children absent from the row.
 */
export function buildTree(tokens: Array<number | null>): TreeNode | null {
  if (tokens.length === 0) return null;
  const root: TreeNode = { value: tokens[0] as number, left: null, right: null };
  const parents: TreeNode[] = [root];
  let p = 0;
  let i = 1;
  while (i < tokens.length) {
    if (p >= parents.length) {
      throw new Error(
        "Cell " +
          String(i + 1) +
          " has no parent: null marks a missing child, and a missing child lists no children of its own.",
      );
    }
    const parent = parents[p];
    p += 1;
    const left = tokens[i];
    i += 1;
    if (left !== null && left !== undefined) {
      const child: TreeNode = { value: left, left: null, right: null };
      parent.left = child;
      parents.push(child);
    }
    if (i < tokens.length) {
      const right = tokens[i];
      i += 1;
      if (right !== null && right !== undefined) {
        const child: TreeNode = { value: right, left: null, right: null };
        parent.right = child;
        parents.push(child);
      }
    }
  }
  return root;
}

/** The tree as a heap row: present values, null where a node is missing. */
export function toHeapRow(root: TreeNode | null): Array<number | null> {
  if (!root) return [];
  const slots = new Map<number, number>();
  let far = 0;
  const place = (node: TreeNode | null, index: number) => {
    if (!node) return;
    slots.set(index, node.value);
    if (index > far) far = index;
    place(node.left, 2 * index + 1);
    place(node.right, 2 * index + 2);
  };
  place(root, 0);
  const row: Array<number | null> = new Array<number | null>(far + 1).fill(null);
  for (const [index, value] of slots) row[index] = value;
  return row;
}
