/** Typed input for 933: the pings, in the order they arrive, with the checks it needs. */

import { wholeNumber } from "../../lib/input";
export const INPUT_PINGS = [1, 100, 3002];

/** Caps that keep a typed run drawable. */
export const MAX_PINGS = 8;
export const MAX_VALUE = 100000;

/**
 * "1, 100, 3002" or "[1, 100, 3002]" -> pings. They have to go up: the problem
 * promises each ping is later than the one before, and a queue of times only
 * makes sense that way.
 */
export function parsePings(raw: string): number[] {
  const text = raw.trim().replace(/^\[/, "").replace(/\]$/, "");
  const parts = text.split(/[,\s]+/).filter(Boolean);
  if (parts.length === 0) throw new Error("Type at least two pings, like 1, 100, 3002.");
  if (parts.length > MAX_PINGS) {
    throw new Error(
      "That is " + String(parts.length) + " pings; the limit is " + String(MAX_PINGS) + ".",
    );
  }
  const pings = parts.map((part) => wholeNumber(part, "pings", MAX_VALUE));
  if (pings.length < 2) throw new Error("Recent Calls needs at least two pings.");
  for (let i = 1; i < pings.length; i += 1) {
    if (pings[i] <= pings[i - 1]) {
      throw new Error(
        "Pings have to go up: " +
          String(pings[i]) +
          " is not later than " +
          String(pings[i - 1]) +
          ".",
      );
    }
  }
  return pings;
}

/**
 * A valid random input: three to six pings, mostly close together with the odd
 * gap wider than the window, so a departure from the front is exercised.
 */
export function randomValues(random: () => number): Record<string, string> {
  const count = 3 + Math.floor(random() * 4);
  const pings: number[] = [];
  let t = Math.floor(random() * 50);
  for (let i = 0; i < count; i += 1) {
    pings.push(t);
    t += random() < 0.25 ? 3000 + Math.floor(random() * 400) : 1 + Math.floor(random() * 900);
  }
  return { pings: pings.join(", ") };
}
