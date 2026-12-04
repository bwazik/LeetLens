/** Typed input for 112: the tree in level order, and the sum wanted. */
import { buildTree, parseTreeRow, toHeapRow } from "../../lib/treeInput";

export const INPUT_TREE = "5,4,8,11,null,13,4,7,2,null,null,null,1";
export const INPUT_TARGET = "22";

/** The most cells one picture can hold: the page's own first example is 13. */
export const MAX_CELLS = 15;

/** The problem's own bounds: -1000 <= Node.val <= 1000 and -1000 <= targetSum <= 1000. */
export const MAX_VALUE = 1000;

/**
 * The typed row, as cells and as the heap row the walk and the picture read.
 *
 * Cells keep the row as it was typed, so the input line shows the reader's own
 * tree; the heap row is what the walk needs to find children by index.
 */
export function readTree(raw: string): {
  tokens: Array<number | null>;
  row: Array<number | null>;
} {
  const tokens = parseTreeRow(raw, { limit: MAX_VALUE, cells: MAX_CELLS });
  return { tokens, row: toHeapRow(buildTree(tokens)) };
}

/** The heap row on its own, for the reference answer. */
export function parseTree(raw: string): Array<number | null> {
  return readTree(raw).row;
}

export function parseTarget(raw: string): number {
  const text = raw.trim();
  if (text.length === 0) throw new Error("Type a target sum, like 22.");
  if (text === "-0") throw new Error('"-0" is zero; type 0.');
  if (!/^-?\d+$/.test(text)) {
    throw new Error('"' + text + '" is not a whole number for the target sum.');
  }
  const value = Number(text);
  if (Math.abs(value) > MAX_VALUE) {
    throw new Error("Keep the target sum between -" + String(MAX_VALUE) + " and " + String(MAX_VALUE) + ".");
  }
  return value;
}

export function showTree(values: Array<number | null>): string {
  return values.length === 0 ? "[]" : values.map((value) => (value === null ? "null" : String(value))).join(",");
}

/**
 * A small tree with a few leaves, so the descent and the unwind both show.
 *
 * The tree is grown one node at a time and written out in level order, so every
 * null in the row is a child of a real node and the row ends on a value. A row
 * built by sprinkling nulls left a trailing null whose parent was itself null,
 * and the parser rightly refuses a cell with no parent.
 */
export function randomValues(random: () => number): Record<string, string> {
  const size = 3 + Math.floor(random() * 3);
  const row: string[] = [String(1 + Math.floor(random() * 6))];
  let filled = 1;
  for (let i = 0; i < row.length && filled < size; i += 1) {
    if (row[i] === "null") continue;
    for (let child = 0; child < 2 && filled < size; child += 1) {
      const missing = random() < 0.25;
      row.push(missing ? "null" : String(1 + Math.floor(random() * 6)));
      if (!missing) filled += 1;
    }
  }
  while (row.length > 1 && row[row.length - 1] === "null") row.pop();
  const target = String(2 + Math.floor(random() * 12));
  return { tree: row.join(","), target };
}
