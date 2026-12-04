/**
 * The answer 322 should produce, worked out by brute force: try every size of coin
 * pile from 0 upward and check whether some combination of that many coins makes
 * the amount exactly. No table, no subproblems, so it cannot inherit a bug from
 * the bottom-up approach.
 */
import { parseAmount, parseNumbers } from "./input";
import { sameAnswer } from "../../lib/answer";

/** Can `amount` be made from exactly `pieces` coins, taken from index `start` on? */
function reachable(coins: number[], start: number, amount: number, pieces: number): boolean {
  if (amount === 0) return true;
  if (pieces === 0) return false;
  for (let i = start; i < coins.length; i += 1) {
    if (coins[i] <= amount && reachable(coins, i, amount - coins[i], pieces - 1)) return true;
  }
  return false;
}

export function fewestCoins(coins: number[], amount: number): number {
  for (let pieces = 0; pieces <= amount; pieces += 1) {
    if (reachable(coins, 0, amount, pieces)) return pieces;
  }
  return -1;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const coins = parseNumbers(values.coins ?? "");
  const amount = parseAmount(values.amount ?? "");
  const expected = String(fewestCoins(coins, amount));
  if (!sameAnswer(result, expected)) {
    return "said " + result.trim() + ", but the brute force says " + expected;
  }
  return null;
}
