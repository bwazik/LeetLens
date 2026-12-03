/**
 * The answer 206 should produce, worked out by reversing the values directly.
 *
 * The list has no duplicate values, so the reversed order is the whole answer:
 * the same values, read back to front.
 */
import { parseNumbers } from "./input";

export function reversedValues(nums: number[]): number[] {
  const out: number[] = [];
  for (let i = nums.length - 1; i >= 0; i -= 1) out.push(nums[i]);
  return out;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const nums = parseNumbers(values.numbers ?? "");
  const expected = "[" + reversedValues(nums).join(", ") + "]";
  const said = result.replace(/\s+/g, " ").trim();
  if (said !== expected) {
    return "said " + said + ", but reversing the input gives " + expected;
  }
  return null;
}
