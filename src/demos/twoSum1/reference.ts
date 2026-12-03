/**
 * The answer 1 should produce, worked out by trying every pair.
 *
 * The pair is not unique, so this checks the result rather than comparing it to
 * one fixed answer: two indices in range, the first before the second, and those
 * two cells summing to the target. When no pair exists the result must be empty.
 */
import { parseNumbers, parseTarget } from "./input";

export function hasPair(nums: number[], target: number): boolean {
  for (let i = 0; i < nums.length; i += 1) {
    for (let j = i + 1; j < nums.length; j += 1) {
      if (nums[i] + nums[j] === target) return true;
    }
  }
  return false;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const nums = parseNumbers(values.numbers ?? "");
  const target = parseTarget(values.target ?? "");
  if (/^\[\s*\]$/.test(result)) {
    return hasPair(nums, target) ? "reported no pair, but one sums to " + String(target) : null;
  }
  const pair = result.match(/^\[\s*(-?\d+)\s*,\s*(-?\d+)\s*\]$/);
  if (!pair) return "result " + JSON.stringify(result) + " is not a pair";
  const i = Number(pair[1]);
  const j = Number(pair[2]);
  if (!(i >= 0 && j >= 0 && i < j && j < nums.length)) {
    return "indices " + String(i) + "," + String(j) + " are not a valid 0-based pair";
  }
  if (nums[i] + nums[j] !== target) {
    return (
      "cells " +
      String(i) +
      " and " +
      String(j) +
      " sum to " +
      String(nums[i] + nums[j]) +
      ", not " +
      String(target)
    );
  }
  if (!hasPair(nums, target)) return "reported a pair but no pair sums to " + String(target);
  return null;
}
