/**
 * The answer 56 should produce, found by brute force: keep joining any two
 * intervals that touch or overlap until no pair does, then list what is left in
 * start order. No sorting sweep, so it cannot inherit a bug from the approach.
 */
import { parseIntervals } from "./input";
import { sameAnswer } from "../../lib/answer";

export function mergeByRepeating(intervals: number[][]): number[][] {
  const pieces = intervals.map((pair) => [pair[0], pair[1]]);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < pieces.length && !changed; i += 1) {
      for (let j = i + 1; j < pieces.length && !changed; j += 1) {
        const a = pieces[i];
        const b = pieces[j];
        if (a[0] <= b[1] && b[0] <= a[1]) {
          pieces[i] = [Math.min(a[0], b[0]), Math.max(a[1], b[1])];
          pieces.splice(j, 1);
          changed = true;
        }
      }
    }
  }
  return pieces.sort((x, y) => x[0] - y[0]);
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const intervals = parseIntervals(values.intervals ?? "");
  const expected = mergeByRepeating(intervals)
    .map((pair) => String(pair[0]) + "," + String(pair[1]))
    .join(" ");
  if (sameAnswer(result, expected)) return null;
  return "said " + result.trim() + ", but the brute force says " + expected;
}
