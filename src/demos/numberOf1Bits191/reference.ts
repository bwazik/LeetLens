/**
 * The answer 191 should produce, worked out by looking at the binary text: the
 * count of the 1s. Nothing about masks or shifts, so it cannot inherit a bug from
 * either approach.
 */
import { parseN } from "./input";

export function countOnes(n: number): number {
  return n.toString(2).split("1").length - 1;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const n = parseN(values.n ?? "");
  const expected = String(countOnes(n));
  if (result.trim() !== expected) {
    return "said " + result.trim() + ", but " + String(n) + " has " + expected + " set bits";
  }
  return null;
}
