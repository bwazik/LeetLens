/**
 * The answer 933 should produce, worked out with a window that only moves
 * forward - no queue, so a mistake in the queue cannot hide behind the same
 * mistake here.
 */
import { parsePings } from "./input";

export function expectedCounts(pings: number[]): number[] {
  const out: number[] = [];
  let low = 0;
  for (let high = 0; high < pings.length; high += 1) {
    while (pings[low] < pings[high] - 3000) low += 1;
    out.push(high - low + 1);
  }
  return out;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const pings = parsePings(values.pings ?? "");
  const expected = "[" + expectedCounts(pings).join(", ") + "]";
  const said = result.replace(/\s+/g, " ").trim();
  if (said !== expected) {
    return "said " + said + ", but the sliding window gives " + expected;
  }
  return null;
}
