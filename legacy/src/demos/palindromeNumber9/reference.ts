/**
 * The answer 9 should produce, worked out on the text of the number: does it read
 * the same backwards? No arithmetic, so it cannot inherit a bug from the loop.
 */
import { parseX } from "./input";

export function isPalindromeText(x: number): boolean {
  const text = String(x);
  return text === text.split("").reverse().join("");
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const x = parseX(values.x ?? "");
  const expected = String(isPalindromeText(x));
  if (result.trim() !== expected) {
    return "said " + result.trim() + ", but " + String(x) + " reads " + expected + " backwards";
  }
  return null;
}
