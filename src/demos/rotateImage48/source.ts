/**
 * 48, the one approach: turn the matrix in place, one ring at a time.
 *
 * The beat is one four-way swap, because that is the whole idea: the four cells
 * of a ring trade values with each other, and nothing is ever written into a
 * second array.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function rotateMatrix(matrix) {
  const n = matrix.length;
  let rings = 0;
  // @step open
  for (let i = 0; i < Math.floor(n / 2); i++) {
    const last = n - 1 - i;
    for (let j = i; j < last; j++) {
      const far = n - 1 - j;
      const temp = matrix[i][j];
      matrix[i][j] = matrix[far][i];
      matrix[far][i] = matrix[n - 1 - i][far];
      matrix[n - 1 - i][far] = matrix[j][n - 1 - i];
      matrix[j][n - 1 - i] = temp;
      // @step swap
    }
    rings = rings + 1;
    // @step ring
  }
  // @step done
  return matrix;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "rotateMatrix";

/**
 * Which cells are in their final place, read off the loop variables: a cell's
 * ring is the smallest of its four distances to an edge, and inside its ring its
 * turn is the index the swap reaches it at. The algorithm keeps no drawing array.
 */
const STATES = `(() => {
  const ring = typeof i === 'undefined' ? (typeof rings === 'undefined' ? 0 : rings) : i;
  const at = typeof i === 'undefined' ? -1 : (typeof j === 'undefined' ? last : j);
  return matrix.flat().map((value, index) => {
    const r = Math.floor(index / n);
    const c = index % n;
    const k = Math.min(r, c, n - 1 - r, n - 1 - c);
    if (k < ring) return 'flooded';
    if (k > ring) return 'land';
    const turn = r === ring ? c : c === ring ? n - 1 - r : r === n - 1 - ring ? n - 1 - c : r;
    if (typeof j !== 'undefined' && turn === at) return 'current';
    return turn <= at ? 'flooded' : 'land';
  });
})()`;

/**
 * The four cells trading this beat, as "from>to" index pairs: the value at each
 * cell moves to the next one round the ring, and the last takes the saved temp.
 */
const PAIRS = `(() => {
  if (typeof i === 'undefined' || typeof j === 'undefined') return [];
  const a = i * n + j;
  const b = (n - 1 - j) * n + i;
  const c = (n - 1 - i) * n + (n - 1 - j);
  const d = j * n + (n - 1 - i);
  return [b + '>' + a, c + '>' + b, d + '>' + c, a + '>' + d];
})()`;

/** The four cells of this beat as "row,col" names, in ring order. */
const CELLS = `(() => {
  if (typeof i === 'undefined' || typeof j === 'undefined') return 'none';
  const name = (r, c) => '(' + r + ',' + c + ')';
  return [name(i, j), name(n - 1 - j, i), name(n - 1 - i, n - 1 - j), name(j, n - 1 - i)].join(' ');
})()`;

/** Swaps done so far: whole rings behind us, plus this ring's own progress. */
const SWAPS = `(() => {
  if (typeof i === 'undefined') return typeof rings === 'undefined' ? 0 : Math.floor((n * n) / 4);
  return i * (n - i) + (typeof j === 'undefined' ? n - 1 - 2 * i : j - i + 1);
})()`;

export const WATCH: WatchEntry[] = [
  { name: "values", expr: "matrix.flat()" },
  { name: "cols", expr: "n" },
  { name: "n", expr: "n" },
  { name: "states", expr: STATES },
  { name: "pairs", expr: PAIRS },
  { name: "cells", expr: CELLS },
  { name: "swaps", expr: SWAPS },
  // The swap note counts inside one ring: the ring's own progress and its own
  // length, so a four-cell ring reads 1 of 3 and never 1 of 4.
  { name: "inRing", expr: "typeof j === 'undefined' ? 0 : j - i + 1" },
  { name: "ringTotal", expr: "typeof i === 'undefined' ? 0 : n - 1 - 2 * i" },
  { name: "total", expr: "Math.floor((n * n) / 4)" },
  {
    name: "ring",
    expr:
      "typeof i !== 'undefined' ? i + 1 : typeof rings !== 'undefined' && rings > 0 ? 'done' : 'none'",
  },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  open: "n = {n}: four cells trade places in every beat, and no cell ever moves to a new array.",
  swap: "Ring {ring}: {cells} trade values in one beat, swap {inRing} of {ringTotal} in this ring.",
  ring: "Ring {ring} is turned: that frame is final now, {swaps} of {total|swap} done.",
  done: "Rotated: {swaps} of {total|swap}, and the matrix never left its own array.",
};
