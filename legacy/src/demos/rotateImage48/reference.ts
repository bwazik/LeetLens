/**
 * The answer 48 should produce, worked out a different way: the transpose, then
 * each row reversed. No rings, no four-way swap, no in-place trick.
 */
import { parseMatrix } from "./input";
import { showRows } from "../../lib/input";

export function expectedRotate(matrix: number[][]): number[][] {
  const n = matrix.length;
  const out = matrix.map((row) => row.map(() => 0));
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      out[c][n - 1 - r] = matrix[r][c];
    }
  }
  return out;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const matrix = parseMatrix(values.matrix ?? "");
  const expected = showRows(expectedRotate(matrix), ",", " ");
  const said = result.replace(/\s+/g, " ").trim();
  if (said !== expected) return "said " + said + ", but the transpose and reverse say " + expected;
  return null;
}
