/**
 * The answer 53 should produce, worked out a different way: every run added up
 * and the best of them kept. No halves, no recursion.
 */
import { parseNums } from "./input";

export function expectedBest(nums: number[]): number {
  let best = nums[0];
  for (let i = 0; i < nums.length; i += 1) {
    let sum = 0;
    for (let j = i; j < nums.length; j += 1) {
      sum += nums[j];
      if (sum > best) best = sum;
    }
  }
  return best;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const nums = parseNums(values.nums ?? "");
  const expected = String(expectedBest(nums));
  const said = result.trim();
  if (said !== expected) return "said " + said + ", but adding every run up says " + expected;
  return null;
}
