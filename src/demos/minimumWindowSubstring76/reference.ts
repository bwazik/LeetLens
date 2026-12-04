/**
 * The answer 76 should produce, worked out by trying every substring: for each
 * start and end, count the letters with plain splits and keep the shortest piece
 * that holds the whole pattern. No sliding window, no map, so it cannot inherit a
 * bug from the approach.
 */
import { parseText, parsePattern } from "./input";
import { sameAnswer } from "../../lib/answer";

function countOf(piece: string, letter: string): number {
  return piece.split(letter).length - 1;
}

function containsAll(piece: string, pattern: string): boolean {
  for (let k = 0; k < pattern.length; k += 1) {
    const letter = pattern.charAt(k);
    if (countOf(piece, letter) < countOf(pattern, letter)) return false;
  }
  return true;
}

export function bruteWindow(text: string, pattern: string): string {
  let best = "";
  for (let start = 0; start < text.length; start += 1) {
    for (let end = start + 1; end <= text.length; end += 1) {
      const piece = text.slice(start, end);
      if (best !== "" && piece.length >= best.length) continue;
      if (containsAll(piece, pattern)) best = piece;
    }
  }
  return best;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const text = parseText(values.text ?? "");
  const pattern = parsePattern(values.pattern ?? "");
  const expected = bruteWindow(text, pattern);
  if (sameAnswer(result, expected)) return null;
  return 'said "' + result + '", but the brute force says "' + expected + '"';
}
