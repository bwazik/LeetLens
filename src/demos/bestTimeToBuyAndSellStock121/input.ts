/** Typed input for 121: one list of prices, at most twelve days, each price from 0 to 100. */
export const INPUT_PRICES = "7, 1, 5, 3, 6, 4";

/** Twelve days is what the row holds, so the walk stays readable on screen. */
export const MAX_LENGTH = 12;

/** A price is a whole number from 0 to 100. */
export const MAX_PRICE = 100;

/** Splits the typed list into trimmed tokens. Accepts "7, 1, 5" and "[7,1,5]". */
export function parseTokens(raw: string): string[] {
  const text = raw.trim().replace(/^\[/, "").replace(/\]$/, "").trim();
  if (text.length === 0) throw new Error("Type at least one price, like 7, 1, 5.");
  const parts = text.split(",").map((part) => part.trim());
  if (parts.some((part) => part.length === 0)) {
    throw new Error("There is an empty price between two commas.");
  }
  return parts;
}

/** Turns the typed list into a real array of prices, or says in plain words what is wrong. */
export function parseNumbers(raw: string): number[] {
  const tokens = parseTokens(raw);
  if (tokens.length > MAX_LENGTH) {
    throw new Error(
      "That is " +
        String(tokens.length) +
        " prices; the row holds at most " +
        String(MAX_LENGTH) +
        ".",
    );
  }
  return tokens.map((token) => {
    const value = Number(token);
    if (!Number.isInteger(value)) throw new Error('"' + token + '" is not a whole number.');
    if (value < 0) throw new Error('"' + token + '" is negative; prices cannot be below 0.');
    if (value > MAX_PRICE) {
      throw new Error(
        '"' + token + '" is over ' + String(MAX_PRICE) + ", the biggest price allowed.",
      );
    }
    return value;
  });
}

/** Short lists with small, repeated and edge prices (0 and the maximum) so a broken line shows. */
export function randomValues(random: () => number): Record<string, string> {
  const length = 2 + Math.floor(random() * 7);
  const prices: number[] = [];
  for (let day = 0; day < length; day += 1) {
    if (random() < 0.1) {
      prices.push(MAX_PRICE);
    } else {
      prices.push(Math.floor(random() * 10));
    }
  }
  return { prices: prices.join(", ") };
}
