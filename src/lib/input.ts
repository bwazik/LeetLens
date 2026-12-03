/**
 * Reading typed input.
 *
 * Every problem with a numeric field does the same three checks: it has to be
 * digits, it has to be inside the cap the picture can hold, and a bad value has to
 * say which field it came from. That is one function; the cap and the field name
 * are the only things that differ.
 */

/** One whole number out of a typed field, or a message naming the field. */
export function wholeNumber(text: string, what: string, limit: number): number {
  if (!/^-?\d+$/.test(text))
    throw new Error('"' + text + '" is not a whole number for ' + what + ".");
  const value = Number(text);
  if (Math.abs(value) > limit) {
    throw new Error("Keep " + what + " between -" + String(limit) + " and " + String(limit) + ".");
  }
  return value;
}

/** Rows of numbers, written back the way the input box takes them. */
export function showRows(grid: number[][], cell: string, row: string): string {
  return grid.map((line) => line.join(cell)).join(row);
}
