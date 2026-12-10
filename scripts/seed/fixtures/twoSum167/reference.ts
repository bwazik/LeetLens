/**
 * The answer 167 should produce, worked out by trying every pair.
 *
 * The answer is not unique - two pointers and every-pair can land on different
 * valid pairs - so this checks the result rather than comparing it to one fixed
 * pair: both indices in range, the first before the second, and the two cells
 * summing to the target. When no pair exists the result must be empty.
 */
import { parseNumbers, parseTarget } from "./input";

export function hasPair(numbers: number[], target: number): boolean {
  for (let i = 0; i < numbers.length; i += 1) {
    for (let j = i + 1; j < numbers.length; j += 1) {
      if (numbers[i] + numbers[j] === target) return true;
    }
  }
  return false;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const numbers = parseNumbers(values.numbers ?? "");
  const target = parseTarget(values.target ?? "");
  if (/^\[\s*\]$/.test(result)) {
    return hasPair(numbers, target) ? "reported no pair, but one sums to " + String(target) : null;
  }
  const pair = result.match(/^\[\s*(-?\d+)\s*,\s*(-?\d+)\s*\]$/);
  if (!pair) return "result " + JSON.stringify(result) + " is not a pair";
  const i = Number(pair[1]);
  const j = Number(pair[2]);
  if (!(i >= 1 && j >= 1 && i < j && j <= numbers.length)) {
    return "indices " + String(i) + "," + String(j) + " are not a valid 1-based pair";
  }
  if (numbers[i - 1] + numbers[j - 1] !== target) {
    return (
      "cells " +
      String(i) +
      " and " +
      String(j) +
      " sum to " +
      String(numbers[i - 1] + numbers[j - 1]) +
      ", not " +
      String(target)
    );
  }
  if (!hasPair(numbers, target)) return "reported a pair but no pair sums to " + String(target);
  return null;
}
