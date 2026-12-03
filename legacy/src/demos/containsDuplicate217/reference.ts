/**
 * The answer 217 should produce, worked out by comparing every pair.
 *
 * The result is a boolean, so the check is the whole answer: does any value
 * appear twice in the input the reader typed?
 */
import { parseNumbers } from "./input";

export function hasDuplicate(nums: number[]): boolean {
  for (let i = 0; i < nums.length; i += 1) {
    for (let j = i + 1; j < nums.length; j += 1) {
      if (nums[i] === nums[j]) return true;
    }
  }
  return false;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const nums = parseNumbers(values.numbers ?? "");
  const expected = hasDuplicate(nums) ? "true" : "false";
  const said = result.trim();
  if (said !== "true" && said !== "false") {
    return "result " + JSON.stringify(result) + " is not a boolean";
  }
  if (said !== expected) {
    return "said " + said + ", but the brute-force check says " + expected;
  }
  return null;
}
