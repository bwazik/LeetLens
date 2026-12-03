/**
 * The answer 46 should produce, worked out a different way: take each number as
 * the first slot in turn, and permute what is left. Plain recursion over the
 * remaining numbers, no used flags and no shared path.
 */
import { parseText } from "./input";

export function expectedPermutations(nums: number[]): string {
  const rows: string[] = [];
  const build = (prefix: number[], rest: number[]): void => {
    if (rest.length === 0) {
      rows.push(prefix.join(","));
      return;
    }
    for (let i = 0; i < rest.length; i += 1) {
      build(
        [...prefix, rest[i]],
        rest.filter((_, j) => j !== i),
      );
    }
  };
  build([], nums);
  return rows.join("|");
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const nums = parseText(values.nums ?? "");
  const expected = expectedPermutations(nums);
  const said = result
    .split("],[")
    .map((row) => row.replace(/[[\]]/g, "").replace(/\s+/g, ""))
    .join("|");
  if (said !== expected) return "said " + said + ", but the arrangement walk says " + expected;
  return null;
}
