/** Typed input for 9: one whole number. */
export const INPUT_X = "12321";

/** Six digits is what the row holds, so a million is the biggest number shown. */
export const MAX_X = 999999;

export function parseX(raw: string): number {
  const text = raw.trim();
  if (text.length === 0) throw new Error("Type a whole number.");
  const value = Number(text);
  if (!Number.isInteger(value)) throw new Error('"' + text + '" is not a whole number.');
  if (Math.abs(value) > MAX_X) {
    throw new Error(
      "That is over " +
        String(MAX_X) +
        "; the row holds six digits, so that is the biggest number.",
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
