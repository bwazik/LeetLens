/**
 * The answer 239 should produce, worked out by brute force: for every window
 * position, scan the k numbers in it and keep the largest. Nothing about deques or
 * indexes, so it cannot inherit a bug from the approach.
 */
import { parseWindow } from "./input";
import { sameAnswer } from "../../lib/answer";

export function bruteWindowMaxima(nums: number[], k: number): number[] {
  const out: number[] = [];
  for (let start = 0; start + k <= nums.length; start += 1) {
    let top = nums[start];
    for (let j = start + 1; j < start + k; j += 1) {
      if (nums[j] > top) top = nums[j];
    }
    out.push(top);
  }
  return out;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const { nums, k } = parseWindow(values.nums ?? "", values.k ?? "");
  const expected = bruteWindowMaxima(nums, k).join(" ");
  if (!sameAnswer(result, expected)) {
    return "said " + result.trim() + ", but the brute force says " + expected;
  }
  return null;
}
