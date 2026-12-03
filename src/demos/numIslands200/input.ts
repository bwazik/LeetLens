/** Typed input for 200: the grid, as rows of 1 (land) and 0 (water). */
export const INPUT_GRID = "1100 1001 0011 0100";

/** Caps that keep a typed grid, and its walk, short enough to watch. */
export const MAX_ROWS = 4;
export const MAX_COLS = 4;
export const MAX_LAND = 7;

export function parseGrid(raw: string): string[][] {
  const rows = raw
    .replace(/[[\]",]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (rows.length === 0) throw new Error("Type the grid as rows, like 1100 1001.");
  if (rows.length > MAX_ROWS) {
    throw new Error(
      "That is " + String(rows.length) + " rows; the picture holds " + String(MAX_ROWS) + ".",
    );
  }
  const cols = rows[0].length;
  if (cols === 0) throw new Error("A row cannot be empty.");
  if (cols > MAX_COLS) {
    throw new Error(
      "That row is " + String(cols) + " wide; the picture holds " + String(MAX_COLS) + ".",
    );
  }
  let land = 0;
  const grid = rows.map((row) => {
    if (row.length !== cols) throw new Error("Every row has to be the same width.");
    for (const char of row) {
      if (char !== "0" && char !== "1") {
        throw new Error('A cell is "1" for land or "0" for water; "' + char + '" is neither.');
      }
      if (char === "1") land += 1;
    }
    return row.split("");
  });
  if (land === 0) throw new Error("Every cell is water, so there is nothing to count.");
  if (land > MAX_LAND) {
    throw new Error(
      "That is " +
        String(land) +
        " land cells; keep it to " +
        String(MAX_LAND) +
        " so the walk stays short.",
    );
  }
  return grid;
}

/** How many islands the grid holds, by joining every land cell that touches. */
export function countIslands(grid: string[][]): number {
  const rows = grid.length;
  const cols = grid[0].length;
  const seen = grid.map((row) => row.map(() => false));
  let islands = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] !== "1" || seen[r][c]) continue;
      islands += 1;
      const stack: Array<[number, number]> = [[r, c]];
      seen[r][c] = true;
      while (stack.length > 0) {
        const [row, col] = stack.pop() as [number, number];
        for (const [dr, dc] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nr = row + dr;
          const nc = col + dc;
          if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
          if (grid[nr][nc] !== "1" || seen[nr][nc]) continue;
          seen[nr][nc] = true;
          stack.push([nr, nc]);
        }
      }
    }
  }
  return islands;
}

/** A valid random grid, from the same bounds the parser enforces. */
export function randomValues(random: () => number): Record<string, string> {
  const rows = 2 + Math.floor(random() * (MAX_ROWS - 1));
  const cols = 2 + Math.floor(random() * (MAX_COLS - 1));
  let land = 0;
  const lines: string[] = [];
  for (let r = 0; r < rows; r += 1) {
    let line = "";
    for (let c = 0; c < cols; c += 1) {
      const fill = land < MAX_LAND && random() < 0.45;
      if (fill) land += 1;
      line += fill ? "1" : "0";
    }
    lines.push(line);
  }
  if (land === 0) lines[0] = "1" + lines[0].slice(1);
  return { grid: lines.join(" ") };
}
