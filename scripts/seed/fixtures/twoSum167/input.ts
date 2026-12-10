/** Typed input for 167: a sorted array and a target, with the checks the problem needs. */

import { wholeNumber } from "../../../../src/lib/input";
export const INPUT_NUMBERS = [1, 3, 5, 8, 11, 15];
export const INPUT_TARGET = 19;

/** Caps that keep a typed input drawable. */
export const MAX_NUMBERS = 12;
export const MAX_VALUE = 10000;

/** "1, 3, 5" or "[1, 3, 5]" -> numbers, with the checks the problem needs. */
export function parseNumbers(raw: string): number[] {
  const text = raw.trim().replace(/^\[/, "").replace(/\]$/, "");
  const parts = text.split(/[,\s]+/).filter(Boolean);
  if (parts.length === 0) throw new Error("Type at least two numbers, like 1, 3, 5, 8, 11, 15.");
  if (parts.length > MAX_NUMBERS) {
    throw new Error(
      "That is " + String(parts.length) + " numbers; the limit is " + String(MAX_NUMBERS) + ".",
    );
  }
  const numbers = parts.map((part) => wholeNumber(part, "numbers", MAX_VALUE));
  if (numbers.length < 2) throw new Error("Two Sum II needs at least two numbers.");
  for (let i = 1; i < numbers.length; i++) {
    if (numbers[i] < numbers[i - 1]) {
      throw new Error(
        "This problem needs the numbers sorted ascending, so " +
          String(numbers[i - 1]) +
          " then " +
          String(numbers[i]) +
          " breaks it.",
      );
    }
  }
  return numbers;
}

export function parseTarget(raw: string): number {
  const text = raw.trim();
  if (text.length === 0) throw new Error("Type a target, like 19.");
  return wholeNumber(text, "the target", MAX_VALUE);
}

/**
 * A valid random input: two to six non-decreasing numbers inside the value cap,
 * and a target that is a real pair's sum about half the time. Sorted is the
 * problem's own requirement, so the generator cannot produce an input the
 * parser would reject.
 */
export function randomValues(random: () => number): Record<string, string> {
  const count = 2 + Math.floor(random() * 5);
  const numbers: number[] = [];
  let value = -10 + Math.floor(random() * 10);
  for (let i = 0; i < count; i += 1) {
    value += Math.floor(random() * 6);
    numbers.push(value);
  }
  const a = Math.floor(random() * count);
  const b = Math.floor(random() * count);
  const target = random() < 0.6 ? numbers[a] + numbers[b] : numbers[0] + numbers[count - 1] + 1;
  return { numbers: numbers.join(", "), target: String(target) };
}
