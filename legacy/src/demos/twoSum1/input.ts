/** Typed input for 1: numbers in any order and a target, with the checks it needs. */

import { wholeNumber } from "../../lib/input";
export const INPUT_NUMBERS = [2, 11, 15, 7];
export const INPUT_TARGET = 9;

/** Caps that keep a typed input drawable. */
export const MAX_NUMBERS = 10;
export const MAX_VALUE = 10000;

/** "2, 11, 15, 7" or "[2, 11, 15, 7]" -> numbers, in the order given. */
export function parseNumbers(raw: string): number[] {
  const text = raw.trim().replace(/^\[/, "").replace(/\]$/, "");
  const parts = text.split(/[,\s]+/).filter(Boolean);
  if (parts.length === 0) throw new Error("Type at least two numbers, like 2, 11, 15, 7.");
  if (parts.length > MAX_NUMBERS) {
    throw new Error(
      "That is " + String(parts.length) + " numbers; the limit is " + String(MAX_NUMBERS) + ".",
    );
  }
  const numbers = parts.map((part) => wholeNumber(part, "numbers", MAX_VALUE));
  if (numbers.length < 2) throw new Error("Two Sum needs at least two numbers.");
  return numbers;
}

export function parseTarget(raw: string): number {
  const text = raw.trim();
  if (text.length === 0) throw new Error("Type a target, like 9.");
  return wholeNumber(text, "the target", MAX_VALUE);
}

/**
 * A valid random input: two to six numbers inside the value cap, and a target
 * that is a real pair's sum about six times in ten, so the found path is
 * exercised more often than not.
 */
export function randomValues(random: () => number): Record<string, string> {
  const count = 2 + Math.floor(random() * 5);
  const numbers: number[] = [];
  for (let i = 0; i < count; i += 1) numbers.push(-9 + Math.floor(random() * 24));
  const a = Math.floor(random() * count);
  let b = Math.floor(random() * count);
  if (b === a) b = (a + 1) % count;
  const target =
    random() < 0.6
      ? numbers[a] + numbers[b]
      : numbers[a] + numbers[b] + 1 + Math.floor(random() * 3);
  return { numbers: numbers.join(", "), target: String(target) };
}
