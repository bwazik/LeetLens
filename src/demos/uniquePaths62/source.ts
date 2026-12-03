/**
 * 62, the one approach: a table where every cell counts the ways into it.
 *
 * The beat is one cell, because that is the whole idea: a cell's number is the
 * number above it plus the number to its left. The top row and the left column
 * have exactly one way in, so they are 1 and add nothing.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function uniquePaths(m, n) {
  const dp = Array.from({ length: m }, () => new Array(n).fill(0));
  // @step table
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (r === 0 || c === 0) {
        dp[r][c] = 1;
        // @step edge
      } else {
        dp[r][c] = dp[r - 1][c] + dp[r][c - 1];
        // @step fill
      }
    }
  }
  // @step answer
  return dp[m - 1][n - 1];
}`;

/** Function declared in SOURCE. */
export const ENTRY = "uniquePaths";

/**
 * What each cell is doing this beat: the cell being written, the two cells it is
 * read from, the cells already filled, and the ones still empty. The algorithm
 * keeps no such array; the positions come from the loop's own counters.
 */
const STATES = `(() => {
  const blank = dp.flat().every((value) => value === 0);
  if (typeof r === 'undefined') {
    return dp.flat().map((value, index) => (blank ? 'water' : index === m * n - 1 ? 'current' : 'land'));
  }
  return dp.flat().map((value, index) => {
    const row = Math.floor(index / n);
    const col = index % n;
    if (row === r && col === c) return 'current';
    if (row === r - 1 && col === c) return 'flooded';
    if (row === r && col === c - 1) return 'flooded';
    if (row < r || (row === r && col < c)) return 'land';
    return 'water';
  });
})()`;

/**
 * The cells this beat adds from, as "from>to" index pairs: the cell above and the
 * cell on the left, arrowed into the cell being written.
 */
const PAIRS = `(() => {
  if (typeof r === 'undefined') return [];
  const at = r * n + c;
  const pairs = [];
  if (r > 0) pairs.push((at - n) + '>' + at);
  if (c > 0) pairs.push((at - 1) + '>' + at);
  return pairs;
})()`;

/** The cell being written, named the way the note names it. After the loops it
 *  is the cell the answer came from. */
const CELL = `(() => {
  if (typeof r !== 'undefined') return '(' + r + ',' + c + ')';
  return dp.flat().every((value) => value === 0) ? '-' : '(' + (m - 1) + ',' + (n - 1) + ')';
})()`;

/** The number in the cell being written: the ways into it. */
const PATHS = `typeof r === 'undefined' ? dp[m - 1][n - 1] : dp[r][c]`;

/** The sum this cell is: "1 + 2" inside the grid, "1" along an edge. */
const FROM = `(() => {
  if (typeof r === 'undefined') return '0';
  if (r === 0 || c === 0) return '1';
  return dp[r - 1][c] + ' + ' + dp[r][c - 1];
})()`;

export const WATCH: WatchEntry[] = [
  // The code's own names first: the table itself and the two counters.
  { name: "dp", expr: "dp" },
  { name: "r", expr: "typeof r === 'undefined' ? 'none' : r" },
  { name: "c", expr: "typeof c === 'undefined' ? 'none' : c" },
  { name: "values", expr: "dp.flat()" },
  { name: "cols", expr: "n" },
  { name: "rows", expr: "m" },
  { name: "cells", expr: "m * n" },
  { name: "states", expr: STATES },
  { name: "pairs", expr: PAIRS },
  { name: "cell", expr: CELL },
  { name: "paths", expr: PATHS },
  { name: "from", expr: FROM },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  table:
    "{rows} by {cols}, {cells|cell} of zeros. Each cell will hold the number of paths into it, and this table is the only memory the walk needs.",
  edge: "{cell} is on the top row or the left column, so it has exactly one way in: 1.",
  fill: "{cell} = {from} = {paths}: the ways into the cell above it, plus the ways into the cell on its left.",
  answer:
    "{paths|path} from the top left corner to the bottom right, and every cell was written once.",
};
