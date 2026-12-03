/** Typed input for 217: a list of numbers, with the checks it needs. */

import { wholeNumber } from "../../lib/input";
export const INPUT_NUMBERS = [1, 2, 3, 1];

/** Caps that keep a typed input drawable. */
export const MAX_NUMBERS = 12;
export const MAX_VALUE = 10000;

/** "1, 2, 3, 1" or "[1, 2, 3, 1]" -> numbers, in the order given. */
export function parseNumbers(raw: string): number[] {
  const text = raw.trim().replace(/^\[/, "").replace(/\]$/, "");
  const parts = text.split(/[,\s]+/).filter(Boolean);
  if (parts.length === 0) throw new Error("Type at least two numbers, like 1, 2, 3, 1.");
  if (parts.length > MAX_NUMBERS) {
    throw new Error(
      "That is " + String(parts.length) + " numbers; the limit is " + String(MAX_NUMBERS) + ".",
    );
  }
  const numbers = parts.map((part) => wholeNumber(part, "numbers", MAX_VALUE));
  if (numbers.length < 2) throw new Error("Contains Duplicate needs at least two numbers.");
  return numbers;
}

/**
 * A valid random input: two to eight numbers drawn from a small range, so a
 * repeat is likely but not certain, and both answers are exercised.
 */
export function randomValues(random: () => number): Record<string, string> {
  const count = 2 + Math.floor(random() * 7);
  const numbers: number[] = [];
  for (let i = 0; i < count; i += 1) numbers.push(1 + Math.floor(random() * 6));
  if (random() < 0.45) {
    const seen = new Set<number>();
    for (let i = 0; i < numbers.length; i += 1) {
      while (seen.has(numbers[i])) numbers[i] = 1 + Math.floor(random() * 40);
      seen.add(numbers[i]);
    }
  }
  return { numbers: numbers.join(", ") };
}
