/** Typed input for 509: one whole number, the index wanted. */
export const INPUT_TEXT = "4";

/** The call tree holds 2*fib(n+1)-1 nodes, so the walk stays inside its beats. */
export const MIN_N = 2;
export const MAX_N = 4;

export function parseText(raw: string): number {
  const value = Number(raw.trim());
  if (!Number.isInteger(value)) throw new Error("n has to be a whole number.");
  if (value < MIN_N) {
    throw new Error(
      "The walk needs n of at least " + String(MIN_N) + " to have a descent and an unwind.",
    );
  }
  if (value > MAX_N) {
    throw new Error(
      "The call tree for " +
        String(value) +
        " is too big to draw; " +
        String(MAX_N) +
        " is the largest here.",
    );
  }
  return value;
}

/** Any small n; the picture is the same shape, only taller. */
export function randomValues(random: () => number): Record<string, string> {
  return { n: String(MIN_N + Math.floor(random() * (MAX_N - MIN_N + 1))) };
}
