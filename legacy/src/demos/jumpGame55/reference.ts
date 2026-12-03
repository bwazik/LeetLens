/**
 * The answer 55 should produce, worked out a different way: walk from the end
 * backwards, and keep the leftmost cell that can still reach the end. No reach
 * carried forward, no jumps taken - the question is asked from the other end.
 */
import { parseNums } from "./input";

export function expectedCanJump(nums: number[]): boolean {
  let need = nums.length - 1;
  for (let i = nums.length - 2; i >= 0; i -= 1) {
    if (i + nums[i] >= need) need = i;
  }
  return need === 0;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const nums = parseNums(values.nums ?? "");
  const expected = expectedCanJump(nums) ? "true" : "false";
  const said = result.trim();
  if (said !== expected) {
    return "said " + said + ", but walking back from the end says " + expected;
  }
  return null;
}
