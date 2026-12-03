/**
 * 54, the one approach: walk, and turn right when the way is blocked.
 *
 * No bounds are tracked by hand. The cursor keeps a heading, and at every cell it
 * asks whether the next cell is off the grid or already taken; if it is, it turns
 * right. That is the whole simulation, and the beat is one cell, because the cell
 * is what the answer is made of.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function spiralOrder(matrix) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const seen = matrix.map((row) => row.map(() => false));
  const out = [];
  let r = 0;
  let c = 0;
  let dr = 0;
  let dc = 1;
  // @step open
  for (let k = 0; k < rows * cols; k = k + 1) {
    out.push(matrix[r][c]);
    seen[r][c] = true;
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || seen[nr][nc]) {
      const turn = dr;
      dr = dc;
      dc = -turn;
    }
    // @step visit
    r = r + dr;
    c = c + dc;
  }
  // @step done
  return out;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "spiralOrder";

/** One state per cell, read off the cursor and the grid of what has been taken. */
const STATES = `(() => {
  const live = typeof r !== 'undefined' && r >= 0 && r < rows && c >= 0 && c < cols;
  const here = live ? r * cols + c : -1;
  return seen.flat().map((was, index) => (index === here ? 'current' : was ? 'flooded' : 'land'));
})()`;

/** Which way the cursor is pointing, in words. */
const HEADING = `typeof dr === 'undefined' ? 'none'
  : dr === 0 && dc === 1 ? 'right'
  : dr === 1 ? 'down'
  : dc === -1 ? 'left'
  : 'up'`;

export const WATCH: WatchEntry[] = [
  { name: "values", expr: "matrix.flat()" },
  { name: "cols", expr: "cols" },
  { name: "states", expr: STATES },
  { name: "out", expr: "out" },
  { name: "heading", expr: HEADING },
  { name: "row", expr: "typeof r === 'undefined' ? 'none' : r" },
  { name: "col", expr: "typeof c === 'undefined' ? 'none' : c" },
  {
    name: "cell",
    expr: "typeof r === 'undefined' || r < 0 || r >= rows || c < 0 || c >= cols ? 'none' : matrix[r][c]",
  },
  { name: "total", expr: "rows * cols" },
];

export const NOTES: Record<string, string> = {
  open: "{total} cells, and the cursor starts at the top left heading right. Every cell is taken once, so there are {total} beats.",
  visit:
    "({row},{col}) holds {cell}, and it goes into the answer. The cursor heads {heading} now: when the next cell is off the grid or already taken, it turns right instead.",
  done: "Every cell taken once, in spiral order: {out}.",
};
