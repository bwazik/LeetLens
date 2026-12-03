/**
 * The answer 509 should produce, worked out a different way: two running values
 * in a loop. No recursion, no memo.
 */
import { parseText } from "./input";

export function expectedFib(n: number): number {
  let a = 0;
  let b = 1;
  for (let i = 0; i < n; i += 1) {
    const next = a + b;
    a = b;
    b = next;
  }
  return a;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const n = parseText(values.n ?? "");
  const expected = String(expectedFib(n));
  const said = result.trim();
  if (said !== expected) return "said " + said + ", but a loop says " + expected;
  return null;
}
