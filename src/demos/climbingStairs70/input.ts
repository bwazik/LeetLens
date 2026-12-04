/** Typed input for 70: one whole number of steps, from 1 to 20. */
export const INPUT_N = "4";

/** Twenty steps keeps the plain recursion quick to walk through. */
/**
 * The plain recursion asks two questions per step, so the walk doubles with every
 * step and the beat ceiling is reached at 16. That is the cap the page advertises,
 * because a cap the run then refuses is worse than a smaller honest one.
 */
export const MAX_N = 16;

export function parseN(raw: string): number {
  const text = raw.trim();
  if (text.length === 0) throw new Error("Type a whole number of steps.");
  const value = Number(text);
  if (!Number.isInteger(value)) throw new Error('"' + text + '" is not a whole number.');
  if (value < 1) throw new Error("There must be at least one step.");
  if (value > MAX_N) {
    throw new Error(
      "That is over " + String(MAX_N) + "; the walk keeps to " + String(MAX_N) + " steps.",
    );
  }
  return value;
}

/** Small, edge and repeated values, so a broken line changes an answer. */
const CHOICES = [1, 2, 2, 3, 4, 5, 5, 6, 7, 8, 10, 12];

export function randomValues(random: () => number): Record<string, string> {
  const pick = Math.floor(random() * CHOICES.length) % CHOICES.length;
  return { n: String(CHOICES[pick]) };
}
