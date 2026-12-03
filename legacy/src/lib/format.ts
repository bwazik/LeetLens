/**
 * How a result is written as text.
 *
 * `format` is handed to the recorder and called with whatever the solution
 * returned, so it has to answer for the shapes these problems produce: a number or
 * a boolean, and a list of numbers. Two shapes, two functions - a problem with a
 * third shape (a matrix, an edge) writes its own, because only it knows how that
 * should read.
 */

/** A number, a boolean or a string, as the text the header shows. */
export function formatText(value: unknown): string {
  return String(value);
}

/** A list of numbers, written the way the notes and examples write one. */
export function formatList(value: unknown): string {
  return "[" + (value as number[]).join(", ") + "]";
}
