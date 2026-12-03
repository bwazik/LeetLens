/**
 * The answer 3 should produce, worked out a different way: every starting point,
 * grown until a character repeats. No window and no map.
 */
import { parseText } from "./input";

export function expectedLongest(text: string): number {
  let best = 0;
  for (let i = 0; i < text.length; i += 1) {
    const seen = new Set<string>();
    for (let j = i; j < text.length; j += 1) {
      if (seen.has(text[j])) break;
      seen.add(text[j]);
      if (j - i + 1 > best) best = j - i + 1;
    }
  }
  return best;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const text = parseText(values.s ?? "");
  const expected = String(expectedLongest(text));
  const said = result.trim();
  if (said !== expected) return "said " + said + ", but growing every start says " + expected;
  return null;
}
