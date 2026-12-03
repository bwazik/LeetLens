/** Typed input for 215: the numbers and k, with the checks they need. */

import { wholeNumber } from "../../lib/input";
export const INPUT_NUMBERS = [3, 2, 1, 5];
export const INPUT_K = 3;

/** Caps that keep a typed run drawable and the arcs readable. */
export const MAX_NUMBERS = 6;
export const MAX_VALUE = 10000;

/** "3, 2, 1, 5" or "[3, 2, 1, 5]" -> numbers, in the order given. */
export function parseNumbers(raw: string): number[] {
  const text = raw.trim().replace(/^\[/, "").replace(/\]$/, "");
  const parts = text.split(/[,\s]+/).filter(Boolean);
  if (parts.length === 0) throw new Error("Type at least two numbers, like 3, 2, 1, 5.");
  if (parts.length > MAX_NUMBERS) {
    throw new Error(
      "That is " + String(parts.length) + " numbers; the limit is " + String(MAX_NUMBERS) + ".",
    );
  }
  const numbers = parts.map((part) => wholeNumber(part, "numbers", MAX_VALUE));
  if (numbers.length < 2) throw new Error("Kth Largest needs at least two numbers.");
  return numbers;
}

export function parseK(raw: string, count: number): number {
  const k = wholeNumber(raw.trim(), "k", MAX_VALUE);
  if (k < 1 || k > count) {
    throw new Error("k has to be between 1 and the number of values (" + String(count) + ").");
  }
  return k;
}

/** A valid random input: three to six distinct values and a k that fits. */
export function randomValues(random: () => number): Record<string, string> {
  const count = 3 + Math.floor(random() * 4);
  const pool = new Set<number>();
  while (pool.size < count) pool.add(Math.floor(random() * 40));
  const k = 1 + Math.floor(random() * count);
  return { numbers: [...pool].join(", "), k: String(k) };
}
