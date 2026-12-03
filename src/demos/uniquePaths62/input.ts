/** Typed input for 62: the grid's two sides, as whole numbers. */
export const INPUT_M = "3";
export const INPUT_N = "3";

/** The most cells the picture holds: one beat per cell, plus two. The algorithm
 *  itself has no such limit; only the drawing does. */
export const MAX_CELLS = 12;

/** One beat for the empty table, one per cell, one for the answer. */
export const MAX_STEPS = 16;

function whole(raw: string, name: string): number {
  const text = raw.trim();
  if (text.length === 0) throw new Error("Type " + name + " as a whole number, like 3.");
  const value = Number(text);
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    throw new Error('"' + text + '" is not a whole number.');
  }
  if (value < 1) throw new Error(name + " has to be at least 1.");
  return value;
}

/** The two sides. Any size runs; whether it fits the picture is a separate check. */
export function parseSize(mRaw: string, nRaw: string): { m: number; n: number } {
  return { m: whole(mRaw, "m"), n: whole(nRaw, "n") };
}

/** The grid is drawable when one beat per cell still fits the band. */
export function fitsPicture(m: number, n: number): boolean {
  return m * n <= MAX_CELLS;
}

/** A grid the picture can hold, from one cell up to a wide strip. */
const SIZES: Array<[number, number]> = [
  [1, 5],
  [2, 2],
  [2, 3],
  [3, 3],
  [2, 4],
  [3, 4],
  [4, 2],
];

export function randomValues(random: () => number): Record<string, string> {
  const [m, n] = SIZES[Math.floor(random() * SIZES.length)];
  return { m: String(m), n: String(n) };
}
