/** Typed input for 9: one whole number. */
export const INPUT_X = "12321";

/** LeetCode's own bound for x: 2^31 - 1. The digits row draws whatever is typed. */
export const MAX_X = 2147483647;

export function parseX(raw: string): number {
  const text = raw.trim();
  if (text.length === 0) throw new Error("Type a whole number.");
  const value = Number(text);
  if (!Number.isInteger(value)) throw new Error('"' + text + '" is not a whole number.');
  if (Math.abs(value) > MAX_X) {
    throw new Error(
      "That is over " +
        String(MAX_X) +
        ", which is the problem's own limit on x.",
    );
  }
  return value;
}

/** A number that is often, but not always, a palindrome. */
export function randomValues(random: () => number): Record<string, string> {
  if (random() < 0.5) {
    const half = 1 + Math.floor(random() * 900);
    const mirrored = String(half) + String(half).split("").reverse().join("");
    return { x: String(Number(mirrored)) };
  }
  let value = 0;
  while (value < 10) value = Math.floor(random() * 999999);
  return { x: String(value) };
}
