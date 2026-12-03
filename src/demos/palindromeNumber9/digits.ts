/**
 * The digits, and what to draw on them.
 *
 * The row keeps the width of the number that was typed, so the digits that have
 * already come off go faint where they stand and the ones still to come off stay
 * lit. The helpers are handed to the recorder as context, so a watch expression
 * can call them with the algorithm's own variables.
 */
export function digitsOf(value: number): string[] {
  return String(value).split("");
}

export function digitWidth(x: number): number {
  return Math.max(3, String(x).length);
}

/** The digits of what is left, in a row as wide as the number that was typed. */
export function digitsAt(remaining: number, width: number): string[] {
  const left = digitsOf(remaining);
  const pad = Array.from({ length: width - left.length }, () => "");
  return pad.concat(left);
}

/** A digit already taken off goes faint; the padding cells stay blank. */
export function tonesAt(remaining: number, width: number): string[] {
  const left = digitsOf(remaining).length;
  return Array.from({ length: width }, (_unused, cell) => (cell < width - left ? "out" : ""));
}

/** The cell holding the digit that comes off next: the last one left, while the loop runs. */
export function peelAt(remaining: number, rev: number, width: number): number {
  if (remaining === 0 || rev >= remaining) return -1;
  return width - 1;
}

/** The digits of the number built so far; nothing built yet is an empty row. */
export function builtAt(rev: number): string[] {
  return rev === 0 ? [] : digitsOf(rev);
}

export function contextFor(x: number) {
  const width = digitWidth(x);
  return {
    width,
    start: x,
    digitsAt: (remaining: number) => digitsAt(remaining, width),
    tonesAt: (remaining: number) => tonesAt(remaining, width),
    peelAt: (remaining: number, rev: number) => peelAt(remaining, rev, width),
    builtAt,
  };
}
