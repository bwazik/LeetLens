/**
 * The answer 70 should produce, worked out by brute force: list every way to
 * split n steps into pieces by choosing which of the gaps between steps get a cut.
 * A split is valid when every piece is 1 or 2 steps long. Nothing about recursion,
 * memos or the Fibonacci pattern, so it cannot inherit a bug from any approach.
 */
import { parseN } from "./input";
import { sameAnswer } from "../../lib/answer";

export function countWays(n: number): number {
  let ways = 0;
  const gaps = n - 1;
  for (let cuts = 0; cuts < 2 ** gaps; cuts += 1) {
    let run = 1;
    let longest = 0;
    for (let gap = 0; gap < gaps; gap += 1) {
      if ((cuts >> gap) & 1) {
        longest = Math.max(longest, run);
        run = 1;
      } else {
        run += 1;
      }
    }
    longest = Math.max(longest, run);
    if (longest <= 2) ways += 1;
  }
  return ways;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const n = parseN(values.n ?? "");
  const expected = String(countWays(n));
  if (!sameAnswer(result, expected)) {
    return "said " + result.trim() + ", but the brute force says " + expected;
  }
  return null;
}
