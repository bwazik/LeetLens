/**
 * The answer 84 should produce, worked out by checking every run of bars. For each
 * start and end pair, the rectangle is the shortest bar in the run times the number
 * of bars. Nothing about stacks or widening from each bar, so it cannot inherit a
 * bug from either approach.
 */
import { parseNumbers } from "./input";
import { sameAnswer } from "../../lib/answer";

export function largestRectangle(heights: number[]): number {
  let best = 0;
  for (let start = 0; start < heights.length; start += 1) {
    for (let end = start; end < heights.length; end += 1) {
      let shortest = Infinity;
      for (let k = start; k <= end; k += 1) {
        shortest = Math.min(shortest, heights[k]);
      }
      best = Math.max(best, shortest * (end - start + 1));
    }
  }
  return best;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const heights = parseNumbers(values.heights ?? "");
  const expected = String(largestRectangle(heights));
  if (!sameAnswer(result, expected)) {
    return "said " + result.trim() + ", but the brute force says " + expected;
  }
  return null;
}
