/**
 * The answer 121 should produce, worked out by trying every pair of days: buy on
 * one day, sell on a later one, keep the best gain (or 0 when no gain is possible).
 * Nothing about running minimums, so it cannot inherit a bug from the one-pass walk.
 */
import { parseNumbers } from "./input";
import { sameAnswer } from "../../lib/answer";

export function bruteBestProfit(prices: number[]): number {
  let best = 0;
  for (let buy = 0; buy < prices.length; buy += 1) {
    for (let sell = buy + 1; sell < prices.length; sell += 1) {
      const gain = prices[sell] - prices[buy];
      if (gain > best) best = gain;
    }
  }
  return best;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const prices = parseNumbers(values.prices ?? "");
  const expected = String(bruteBestProfit(prices));
  if (!sameAnswer(result, expected)) {
    return "said " + result.trim() + ", but the brute force says " + expected;
  }
  return null;
}
