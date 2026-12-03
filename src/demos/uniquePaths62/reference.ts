/**
 * The answer 62 should produce, worked out a different way: the number of paths
 * is the binomial coefficient of (m+n-2 choose m-1). No table, no grid, no sum of
 * neighbours - just counting the ways to arrange the moves.
 */
import { parseSize } from "./input";

export function expectedPaths(m: number, n: number): number {
  let ways = 1;
  const down = Math.min(m - 1, n - 1);
  for (let i = 1; i <= down; i += 1) {
    ways = (ways * (m + n - 1 - i)) / i;
  }
  return Math.round(ways);
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const { m, n } = parseSize(values.m ?? "", values.n ?? "");
  const expected = String(expectedPaths(m, n));
  const said = result.trim();
  if (said !== expected) {
    return "said " + said + ", but " + String(m) + " by " + String(n) + " choose says " + expected;
  }
  return null;
}
