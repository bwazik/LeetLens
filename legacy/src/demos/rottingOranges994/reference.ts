/**
 * The answer 994 should produce, worked out a different way: a multi-source BFS
 * that records a distance per cell instead of rotting the grid a minute at a
 * time. The answer is the largest distance to a fresh orange, or -1 if one was
 * never reached.
 */
import { parseGrid } from "./input";

export function expectedMinutes(grid: number[][]): number {
  const rows = grid.length;
  const cols = grid[0].length;
  const dist = grid.map((row) => row.map(() => -1));
  const queue: Array<[number, number]> = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] === 2) {
        dist[r][c] = 0;
        queue.push([r, c]);
      }
    }
  }
  let head = 0;
  while (head < queue.length) {
    const [r, c] = queue[head];
    head += 1;
    for (const [dr, dc] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
      if (grid[nr][nc] !== 1 || dist[nr][nc] !== -1) continue;
      dist[nr][nc] = dist[r][c] + 1;
      queue.push([nr, nc]);
    }
  }
  let answer = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] !== 1) continue;
      if (dist[r][c] === -1) return -1;
      answer = Math.max(answer, dist[r][c]);
    }
  }
  return answer;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const grid = parseGrid(values.grid ?? "");
  const expected = String(expectedMinutes(grid));
  const said = result.trim();
  if (said !== expected) {
    return "said " + said + ", but the distance BFS says " + expected;
  }
  return null;
}
