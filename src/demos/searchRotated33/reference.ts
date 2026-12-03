/**
 * The answer 33 should produce, worked out a different way: read every cell and
 * take the first one that matches. No range, no halves, no rotation.
 */
import { parseNums, parseTarget } from "./input";

export function expectedIndex(nums: number[], target: number): number {
  for (let i = 0; i < nums.length; i += 1) {
    if (nums[i] === target) return i;
  }
  return -1;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const nums = parseNums(values.nums ?? "");
  const target = parseTarget(values.target ?? "");
  const expected = String(expectedIndex(nums, target));
  const said = result.replace(/\s+/g, " ").trim();
  if (said !== expected) return "said " + said + ", but a plain scan says " + expected;
  return null;
}
