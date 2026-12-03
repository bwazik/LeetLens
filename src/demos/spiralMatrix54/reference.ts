/**
 * The order 54 should produce, worked out the other way: keep four bounds and walk
 * each edge in turn, shrinking them. No heading, no visited grid, so it cannot
 * inherit a bug from the simulation.
 */
import { parseGrid } from "./input";

export function spiralByBounds(matrix: number[][]): number[] {
  const out: number[] = [];
  let top = 0;
  let bottom = matrix.length - 1;
  let left = 0;
  let right = matrix[0].length - 1;
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c += 1) out.push(matrix[top][c]);
    top += 1;
    for (let r = top; r <= bottom; r += 1) out.push(matrix[r][right]);
    right -= 1;
    if (top <= bottom) {
      for (let c = right; c >= left; c -= 1) out.push(matrix[bottom][c]);
      bottom -= 1;
    }
    if (left <= right) {
      for (let r = bottom; r >= top; r -= 1) out.push(matrix[r][left]);
      left += 1;
    }
  }
  return out;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const grid = parseGrid(values.grid ?? "");
  const expected = "[" + spiralByBounds(grid).join(", ") + "]";
  const said = result.trim().replace(/\s+/g, " ");
  if (said !== expected) {
    return "said " + said + ", but walking the four edges in turn says " + expected;
  }
  return null;
}
