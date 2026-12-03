/** Typed input for 48: a square matrix, rows separated by spaces, cells by commas. */
export const INPUT_MATRIX = "1,2,3,4 5,6,7,8 9,10,11,12 13,14,15,16";

/** The widest matrix the picture holds: five columns, and the walk stays short. */
export const MAX_N = 5;

export function parseMatrix(raw: string): number[][] {
  const rows = raw.replace(/[[\]]/g, " ").split(/\s+/).filter(Boolean);
  if (rows.length === 0) throw new Error("Type the matrix as rows, like 1,2,3,4 5,6,7,8.");
  if (rows.length > MAX_N) {
    throw new Error(
      "That is " + String(rows.length) + " rows; the picture holds " + String(MAX_N) + ".",
    );
  }
  const cells = rows.map((row) =>
    row
      .split(",")
      .map((cell) => cell.trim())
      .filter((cell) => cell.length > 0),
  );
  const n = cells[0].length;
  if (n !== rows.length) {
    throw new Error(
      "Rotating in place needs a square matrix; this one is " +
        String(rows.length) +
        " by " +
        String(n) +
        ".",
    );
  }
  return cells.map((row) => {
    if (row.length !== n) throw new Error("Every row has to be the same length.");
    return row.map((cell) => {
      const value = Number(cell);
      if (!Number.isFinite(value) || !Number.isInteger(value)) {
        throw new Error('"' + cell + '" is not a whole number.');
      }
      return value;
    });
  });
}

/** A matrix as the run reports it: rows joined by commas, rows separated by spaces. */
/** A valid random matrix: distinct values, so a swap is visible in the picture. */
export function randomValues(random: () => number): Record<string, string> {
  const n = 3 + Math.floor(random() * 2);
  const rows: string[] = [];
  let next = 1 + Math.floor(random() * 9);
  for (let r = 0; r < n; r += 1) {
    const row: string[] = [];
    for (let c = 0; c < n; c += 1) {
      row.push(String(next));
      next += 1;
    }
    rows.push(row.join(","));
  }
  return { matrix: rows.join(" ") };
}
