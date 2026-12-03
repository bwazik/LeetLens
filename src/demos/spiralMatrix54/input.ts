import { showRows } from "../../lib/input";
/** Typed input for 54: the grid, rows by space, cells by comma. */
export const INPUT_GRID = "1,2,3,4 5,6,7,8 9,10,11,12";

/** The most cells the picture holds. */
export const MAX_CELLS = 12;

export function parseGrid(raw: string): number[][] {
  const rows = raw
    .replace(/[[\]]/g, " ")
    .split(/[/\s]+/)
    .filter(Boolean);
  if (rows.length === 0) throw new Error("Type the grid as rows, like 1,2,3 4,5,6.");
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
      if (!Number.isInteger(value)) throw new Error('"' + cell + '" is not a whole number.');
      if (Math.abs(value) > 99) throw new Error("Keep the numbers small: at most two digits.");
      return value;
    }),
  );
}

/** A grid whose cells are 1, 2, 3, ... so the spiral order is easy to read. */
export function randomValues(random: () => number): Record<string, string> {
  const shapes: Array<[number, number]> = [
    [2, 2],
    [2, 3],
    [3, 3],
    [3, 4],
    [4, 3],
    [2, 5],
  ];
  const [rows, cols] = shapes[Math.floor(random() * shapes.length)];
  const grid: number[][] = [];
  let next = 1;
  for (let r = 0; r < rows; r += 1) {
    const row: number[] = [];
    for (let c = 0; c < cols; c += 1) {
      row.push(next);
      next += 1;
    }
    grid.push(row);
  }
  return { grid: showRows(grid, ", ", " / ") };
}
