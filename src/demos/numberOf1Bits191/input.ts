/** Typed input for 191: one whole number, at most ten bits wide. */
export const INPUT_N = "170";

/** Ten bits is what the row holds, so 1023 is the biggest number it can show. */
export const MAX_N = 1023;

export function parseN(raw: string): number {
  const text = raw.trim();
  if (text.length === 0) throw new Error("Type a whole number.");
  const value = Number(text);
  if (!Number.isInteger(value)) throw new Error('"' + text + '" is not a whole number.');
  if (value < 0) throw new Error("The number cannot be negative.");
  if (value > MAX_N) {
    throw new Error(
      "That is over " + String(MAX_N) + ". The problem allows up to 2147483647; the row holds ten bits, so the drawing keeps to " + String(MAX_N) + ".",
    );
  }
  return value;
}

/** A number with a few bits set, so both walks have something to chew on. */
export function randomValues(random: () => number): Record<string, string> {
  let value = 0;
  for (let bit = 0; bit < 10; bit += 1) {
    if (random() < 0.45) value += Math.pow(2, bit);
  }
  if (value === 0) value = 6;
  return { n: String(value) };
}
