/**
 * 200, the one approach: scan the grid, and every time land turns up that no
 * island has reached, flood it and count it. A cell is flooded when it is popped, not when it is queued.
 *
 * The beat is one cell of flood, so the picture shows an island being covered
 * rather than a number going up.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function numIslands(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  const seen = [];
  for (let r = 0; r < rows; r += 1) seen.push(new Array(cols).fill(false));
  const flooded = [];
  for (let r = 0; r < rows; r += 1) flooded.push(new Array(cols).fill(false));
  const stack = [];
  let islands = 0;
  // @step start
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] === '1' && !seen[r][c]) {
        islands = islands + 1;
        // @step found
        stack.push([r, c]);
        seen[r][c] = true;
        while (stack.length > 0) {
          const [row, col] = stack.pop();
          flooded[row][col] = true;
          // @step flood
          for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nr = row + dr;
            const nc = col + dc;
            if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
            if (grid[nr][nc] !== '1' || seen[nr][nc]) continue;
            seen[nr][nc] = true;
            stack.push([nr, nc]);
          }
        }
      }
    }
  }
  // @step count
  return islands;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "numIslands";

/**
 * Which cell is being read comes from the algorithm's own row and column. The
 * flood state comes from `seen`, which the algorithm keeps anyway, so the picture
 * never needs a drawing array of its own.
 */
const AT = `(typeof row === 'undefined' ? (typeof r === 'undefined' ? 'none' : r + ',' + c) : row + ',' + col)`;

export const WATCH: WatchEntry[] = [
  { name: "values", expr: "grid.flat()" },
  { name: "cols", expr: "cols" },
  { name: "islands", expr: "islands" },
  { name: "at", expr: AT },
  {
    name: "open",
    expr: "grid.flat().filter((value, index) => value === '1' && !flooded[Math.floor(index / cols)][index % cols]).length",
  },
  {
    name: "states",
    expr: `(() => {
      const here = ${AT};
      return grid.flat().map((value, index) => {
        const r = Math.floor(index / cols);
        const c = index % cols;
        if (value !== '1') return 'water';
        if (r + ',' + c === here) return beat === 'flood' ? 'flooded' : 'current';
        return flooded[r][c] ? 'flooded' : 'land';
      });
    })()`,
  },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  start:
    "A cell is land (1) or water (0). An island is land joined up, down, left and right: corners do not count.",
  found: "Land at {at} that no island has reached yet, so island {islands} starts here.",
  flood: "Flood {at} into island {islands}. Land still unflooded: {open}.",
  count: "The whole grid has been read, so the answer is {islands|island}.",
};
