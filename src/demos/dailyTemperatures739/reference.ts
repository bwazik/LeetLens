/**
 * The answer 739 should produce, worked out day by day: for each day, grow the
 * window of days after it one at a time and stop at the first day where the running
 * highest temperature beats today. It never scans for a warmer day directly and never
 * uses a stack, so it cannot inherit a bug from either approach.
 */
import { parseNumbers } from "./input";
import { sameAnswer } from "../../lib/answer";

export function expectedWaits(temps: number[]): number[] {
  return temps.map((today, i) => {
    let highest = -Infinity;
    for (let d = 1; i + d < temps.length; d += 1) {
      highest = Math.max(highest, temps[i + d]);
      if (highest > today) return d;
    }
    return 0;
  });
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const temps = parseNumbers(values.temperatures ?? "");
  const expected = "[" + expectedWaits(temps).join(",") + "]";
  if (!sameAnswer(result, expected)) {
    return "said " + result.trim() + ", but the brute force says " + expected;
  }
  return null;
}
