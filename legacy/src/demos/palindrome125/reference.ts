/**
 * The answer 125 should produce, worked out a different way: keep only the
 * letters and digits, then compare the string with its own reverse. No pointers.
 */
import { parseText } from "./input";

export function expectedPalindrome(text: string): boolean {
  const kept = text
    .toLowerCase()
    .split("")
    .filter((ch) => /[a-z0-9]/.test(ch));
  return kept.join("") === [...kept].reverse().join("");
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const text = parseText(values.text ?? "");
  const expected = String(expectedPalindrome(text));
  const said = result.replace(/\s+/g, " ").trim();
  if (said !== expected) return "said " + said + ", but the reverse says " + expected;
  return null;
}
