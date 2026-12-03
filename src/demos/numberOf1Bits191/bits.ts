/**
 * The row of bits, and what to draw on it.
 *
 * The width is fixed by the number that was typed, so the row keeps its length for
 * the whole walk: a cleared bit turns into a 0 where it stands, and a shifted
 * number slides right through the same cells. The functions are handed to the
 * recorder as context, so a watch expression can call them with the algorithm's own
 * variables.
 */
import { parseN } from "./input";

export function bitWidth(n: number): number {
  let width = 1;
  while (n >= Math.pow(2, width)) width += 1;
  return Math.max(4, width);
}

export function bitsOf(n: number, width: number): string[] {
  return Array.from({ length: width }, (_unused, cell) =>
    String(Math.floor(n / Math.pow(2, width - 1 - cell)) % 2),
  );
}

/** A 1 is the thing being counted, so the 0s stay faint. */
export function tonesOf(n: number, width: number): string[] {
  return bitsOf(n, width).map((bit) => (bit === "1" ? "" : "out"));
}

/** The cell holding the lowest set bit: the one the clear approach takes next. */
export function lowestCell(n: number, width: number): number {
  if (n === 0) return -1;
  let pos = 0;
  while (Math.floor(n / Math.pow(2, pos)) % 2 === 0) pos += 1;
  return width - 1 - pos;
}

/** The cell holding bit 0: the one the shift approach reads next. */
export function lastCell(n: number, width: number): number {
  return n === 0 ? -1 : width - 1;
}

export function countBits(n: number): number {
  let left = 0;
  let rest = n;
  while (rest > 0) {
    left += rest % 2;
    rest = Math.floor(rest / 2);
  }
  return left;
}

/** The width is fixed by the input, so every watch expression sees the same row. */
export function contextFor(n: number) {
  const width = bitWidth(parseN(String(n)));
  return {
    width,
    bitsOf,
    tonesOf,
    lowestCell: (value: number) => lowestCell(value, width),
    lastCell: (value: number) => lastCell(value, width),
    countBits,
  };
}
