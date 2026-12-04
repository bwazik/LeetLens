/**
 * The answer 136 should produce, worked out by brute force: for each number, count
 * how many times it appears and keep the one that appears exactly once. No XOR and
 * no running value, so it cannot inherit a bug from the approach.
 */
import { parseNumbers } from "./input";
import { sameAnswer } from "../../lib/answer";

export function loneValue(nums: number[]): number {
  for (const candidate of nums) {
    let copies = 0;
    for (const other of nums) {
      if (other === candidate) copies += 1;
    }
    if (copies === 1) return candidate;
  }
  return NaN;
}

/** Drops a surrounding pair of square brackets so "[2,2,1]" and "2, 2, 1" read the same. */
function withoutBrackets(raw: string): string {
  const text = raw.trim();
  if (text.startsWith("[") && text.endsWith("]")) {
    return text.slice(1, -1).trim();
  }
  return text;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const nums = parseNumbers(withoutBrackets(values.nums ?? ""));
  const expected = String(loneValue(nums));
  if (sameAnswer(result, expected)) return null;
  return "said " + result.trim() + ", but the brute force says " + expected;
}
