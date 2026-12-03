/**
 * The answer 912 should produce, worked out a different way: the language's own
 * sort, on a copy. No runs, no passes, no merge.
 */
import { parseNums } from "./input";

export function expectedSorted(nums: number[]): number[] {
  return [...nums].sort((a, b) => a - b);
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const nums = parseNums(values.nums ?? "");
  const expected = expectedSorted(nums).join(",");
  const said = result.replace(/\s+/g, "");
  if (said !== expected) return "said " + said + ", but a plain sort says " + expected;
  return null;
}
