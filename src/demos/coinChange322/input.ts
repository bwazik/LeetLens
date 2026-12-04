/** Typed input for 322: a list of coin values and one target amount, both whole numbers. */
export const INPUT_COINS = "1, 2, 5";

export const INPUT_AMOUNT = "11";

/** Coins are kept small so the table of amounts stays short enough to read. */
export const MAX_COIN = 100;

/** The table has one cell per amount from 0 up to this, so it stays short. */
export const MAX_AMOUNT = 100;

/** At most this many coin values, so the coin loop stays short. */
export const MAX_COINS = 12;

/** Splits a list typed with spaces or commas into its pieces. */
export function parseTokens(raw: string): string[] {
  const parts = raw
    .trim()
    .split(/[\s,]+/)
    .filter((part) => part.length > 0);
  if (parts.length === 0) throw new Error("Type at least one coin value.");
  return parts;
}

/** Reads the coin values as real numbers, each a whole number from 1 to MAX_COIN. */
export function parseNumbers(raw: string): number[] {
  const tokens = parseTokens(raw);
  if (tokens.length > MAX_COINS) {
    throw new Error("Use at most " + String(MAX_COINS) + " coin values.");
  }
  return tokens.map((text) => {
    const value = Number(text);
    if (!Number.isInteger(value)) throw new Error('"' + text + '" is not a whole number.');
    if (value < 1 || value > MAX_COIN) {
      throw new Error(
        '"' +
          text +
          '" is not a coin value; coins are whole numbers from 1 to ' +
          String(MAX_COIN) +
          ".",
      );
    }
    return value;
  });
}

/** Reads the target amount: a whole number from 0 to MAX_AMOUNT. */
export function parseAmount(raw: string): number {
  const text = raw.trim();
  if (text.length === 0) throw new Error("Type a target amount.");
  const value = Number(text);
  if (!Number.isInteger(value)) throw new Error('"' + text + '" is not a whole number.');
  if (value < 0) throw new Error("The amount cannot be negative.");
  if (value > MAX_AMOUNT) {
    throw new Error("That is over " + String(MAX_AMOUNT) + "; the table stops there.");
  }
  return value;
}

/** Small coin sets with repeats and a few edge amounts, so a broken line gets caught. */
export function randomValues(random: () => number): Record<string, string> {
  const pool = [1, 2, 3, 4, 5, 7, 10, 12];
  const count = 1 + Math.floor(random() * 4);
  const coins: number[] = [];
  for (let i = 0; i < count; i += 1) {
    coins.push(pool[Math.floor(random() * pool.length)]);
  }
  const amount = Math.floor(random() * 21);
  return { coins: coins.join(", "), amount: String(amount) };
}
