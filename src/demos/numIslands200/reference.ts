/**
 * The answer 200 should produce, worked out a different way: join every land cell
 * to its land neighbours with a union-find, then count the groups left. No scan,
 * no stack, no flood.
 */
import { parseGrid } from "./input";

export function expectedIslands(grid: string[][]): number {
  const rows = grid.length;
  const cols = grid[0].length;
  const parent: number[] = [];
  for (let i = 0; i < rows * cols; i += 1) parent.push(i);

  const find = (a: number): number => {
    let root = a;
    while (parent[root] !== root) root = parent[root];
    return root;
  };
  const join = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] !== "1") continue;
      if (r + 1 < rows && grid[r + 1][c] === "1") join(r * cols + c, (r + 1) * cols + c);
      if (c + 1 < cols && grid[r][c + 1] === "1") join(r * cols + c, r * cols + c + 1);
    }
  }

  const roots = new Set<number>();
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] === "1") roots.add(find(r * cols + c));
    }
  }
  return roots.size;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const grid = parseGrid(values.grid ?? "");
  const expected = String(expectedIslands(grid));
  const said = result.replace(/\s+/g, " ").trim();
  if (said !== expected) return "said " + said + ", but the joined groups say " + expected;
  return null;
}
