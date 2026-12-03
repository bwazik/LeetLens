/** fib(n) for the message below; n stays small because it is only used on rejects. */
function fibAt(n: number): number {
  let a = 0;
  let b = 1;
  for (let i = 0; i < n; i += 1) {
    const next = a + b;
    a = b;
    b = next;
  }
  return a;
}

/** Typed input for 509: one whole number, the index wanted. */
export const INPUT_TEXT = "4";

/** The call tree holds 2*fib(n+1)-1 nodes, so the walk stays inside its beats. */
export const MIN_N = 0;
export const MAX_N = 6;

export function parseText(raw: string): number {
  const value = Number(raw.trim());
  if (!Number.isInteger(value)) throw new Error("n has to be a whole number.");
  if (value < MIN_N) {
    throw new Error("n has to be 0 or more; fib(0) is the first number.");
  }
  if (value > MAX_N) {
    throw new Error(
      "fib(" +
        String(value) +
        ") is a call tree of " +
        String(2 * fibAt(value + 1) - 1) +
        " calls, too big to draw; this picture holds up to n = " +
        String(MAX_N) +
        ". The problem itself allows 0 to 30.",
    );
  }
  return value;
}

/** Any small n; the picture is the same shape, only taller. */
export function randomValues(random: () => number): Record<string, string> {
  return { n: String(MIN_N + Math.floor(random() * (MAX_N - MIN_N + 1))) };
}
