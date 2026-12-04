/**
 * The answer 72 should produce, worked out by brute force over alignments rather
 * than by a table. Every way of keeping some letters of word1 and pairing them, in
 * order, with some letters of word2 is tried: the unpaired letters of word1 are
 * deletions, the unpaired letters of word2 are insertions, and each pair that
 * differs is one replacement. The cheapest alignment is the answer. Nothing here
 * fills a table, so it cannot inherit a bug from the approach.
 */
import { parseWord } from "./input";
import { sameAnswer } from "../../lib/answer";

function indicesOf(mask: number, size: number): number[] {
  const found: number[] = [];
  for (let bit = 0; bit < size; bit += 1) {
    if ((mask >> bit) & 1) found.push(bit);
  }
  return found;
}

export function bruteDistance(word1: string, word2: string): number {
  const n1 = word1.length;
  const n2 = word2.length;
  let best = Infinity;
  for (let maskA = 0; maskA < 1 << n1; maskA += 1) {
    const kept1 = indicesOf(maskA, n1);
    for (let maskB = 0; maskB < 1 << n2; maskB += 1) {
      const kept2 = indicesOf(maskB, n2);
      if (kept1.length !== kept2.length) continue;
      const k = kept1.length;
      let cost = n1 - k + (n2 - k);
      for (let t = 0; t < k; t += 1) {
        if (word1[kept1[t]] !== word2[kept2[t]]) cost += 1;
      }
      if (cost < best) best = cost;
    }
  }
  return best;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const word1 = parseWord(values.word1 ?? "", "word1");
  const word2 = parseWord(values.word2 ?? "", "word2");
  const expected = String(bruteDistance(word1, word2));
  if (!sameAnswer(result, expected)) {
    return "said " + result.trim() + ", but the brute force says " + expected;
  }
  return null;
}
