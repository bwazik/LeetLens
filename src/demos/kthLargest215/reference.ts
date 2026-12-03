/**
 * The answer 215 should produce, worked out by sorting - a different route, so a
 * mistake in the heap cannot agree with a mistake in the check.
 */
import { parseNumbers, parseK } from "./input";

export function kthLargest(nums: number[], k: number): number {
  const sorted = nums.slice().sort((a, b) => a - b);
  return sorted[sorted.length - k];
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const nums = parseNumbers(values.numbers ?? "");
  const k = parseK(values.k ?? "", nums.length);
  const expected = String(kthLargest(nums, k));
  const said = result.trim();
  if (said !== expected) {
    return "said " + said + ", but sorting says the " + String(k) + "th largest is " + expected;
  }
  return null;
}
