/** Typed input for 136: a list of whole numbers, each one a pair except a single one. */
export const INPUT_NUMS = "2, 2, 1";

/** LeetCode's bounds: up to 30000 numbers, each between -30000 and 30000. */
export const MAX_LENGTH = 30000;
export const MAX_ABS = 30000;

/** Splits the typed list on commas into trimmed tokens, and says what is wrong when a token is empty. A surrounding pair of square brackets is allowed and ignored. */
export function parseTokens(raw: string): string[] {
  let text = raw.trim();
  if (text.startsWith("[") && text.endsWith("]")) {
    text = text.slice(1, -1).trim();
  }
  if (text.length === 0) throw new Error("Type at least one number, such as 2, 2, 1.");
  const tokens = text.split(",").map((token) => token.trim());
  for (const token of tokens) {
    if (token.length === 0) throw new Error("There is an empty spot between two commas.");
  }
  if (tokens.length > MAX_LENGTH) {
    throw new Error("That is more than " + String(MAX_LENGTH) + " numbers; the list is too long.");
  }
  return tokens;
}

/** Turns the typed list into real numbers, rejecting anything that is not a whole number in range. */
export function parseNumbers(raw: string): number[] {
  return parseTokens(raw).map((token) => {
    const value = Number(token);
    if (!Number.isInteger(value)) throw new Error('"' + token + '" is not a whole number.');
    if (value < -MAX_ABS || value > MAX_ABS) {
      throw new Error(
        '"' + token + '" is outside the range -' + String(MAX_ABS) + " to " + String(MAX_ABS) + ".",
      );
    }
    return value;
  });
}

/**
 * Small lists where one value is alone and every other value appears twice.
 * Edge values, zero, negatives and repeats are all in the pool so a broken line shows.
 */
export function randomValues(random: () => number): Record<string, string> {
  const pool = [-30000, -7, -3, -2, -1, 0, 1, 2, 3, 7, 30000];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const held = pool[i];
    pool[i] = pool[j];
    pool[j] = held;
  }
  const pairs = 1 + Math.floor(random() * 4);
  const chosen = pool.slice(0, pairs + 1);
  const single = chosen[0];
  const list: number[] = [single];
  for (const value of chosen.slice(1)) {
    list.push(value, value);
  }
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const held = list[i];
    list[i] = list[j];
    list[j] = held;
  }
  return { nums: list.join(", ") };
}
