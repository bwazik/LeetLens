/** Typed input for 994: the grid, rows by space, cells by comma. */
export const INPUT_GRID = "2,1,1 1,1,0 0,1,1";

/** The most cells the picture holds. */
export const MAX_CELLS = 12;

export function parseGrid(raw: string): number[][] {
  const rows = raw.replace(/[[\]]/g, " ").split(/\s+/).filter(Boolean);
  if (rows.length === 0) throw new Error("Type the grid as rows, like 2,1,1 1,1,0 0,1,1.");
  const grid = rows.map((row) =>
    row
      .split(",")
      .map((cell) => cell.trim())
      .filter((cell) => cell.length > 0),
  );
  const cols = grid[0].length;
  if (grid.some((row) => row.length !== cols)) {
    throw new Error("Every row has to be the same length.");
  }
  if (rows.length * cols > MAX_CELLS) {
    throw new Error(
      "That is " +
        String(rows.length) +
        " by " +
        String(cols) +
        " = " +
        String(rows.length * cols) +
        " cells; the picture holds " +
        String(MAX_CELLS) +
        ".",
    );
  }
  return grid.map((row) =>
    row.map((cell) => {
      const value = Number(cell);
      if (value !== 0 && value !== 1 && value !== 2) {
        throw new Error('"' + cell + '" is not 0, 1 or 2.');
      }
      return value;
    }),
  );
}

/** A small grid with some fresh oranges and at least one rotten one. */
export function randomValues(random: () => number): Record<string, string> {
  const rows = 2 + Math.floor(random() * 2);
  const cols = 2 + Math.floor(random() * 2);
  const cells: string[] = [];
  for (let r = 0; r < rows; r += 1) {
    const row: string[] = [];
    for (let c = 0; c < cols; c += 1) {
      const roll = random();
      row.push(roll < 0.2 ? "0" : roll < 0.6 ? "1" : "2");
    }
    cells.push(row.join(","));
  }
  return { grid: cells.join(" ") };
}
