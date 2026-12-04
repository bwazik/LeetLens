/** Typed input for 239: a list of whole numbers and a window size k. */

/** The worked example, written the way a learner would type it. */
export const INPUT_NUMS = "1, 3, -1, -3, 5, 3, 6, 7";

/** The window size of the worked example. */
export const INPUT_K = "3";

/** The drawing keeps to twenty cells, so the longest list is twenty numbers. */
export const MAX_LENGTH = 20;

/** Each number must sit between these bounds. */
export const MAX_VALUE = 10000;

/** Splits a typed list on commas or spaces and drops the empty pieces. */
export function parseTokens(raw: string): string[] {
  const tokens = raw
    .trim()
    .split(/[\s,]+/)
    .filter((token) => token.length > 0);
  if (tokens.length === 0) throw new Error("Type at least one number.");
  return tokens;
}

/** Reads the typed list of numbers into a real array, or says why it cannot. */
export function parseNumbers(raw: string): number[] {
  const tokens = parseTokens(raw);
  if (tokens.length > MAX_LENGTH) {
    throw new Error(
      "That list has " +
        String(tokens.length) +
        " numbers. The drawing keeps to " +
        String(MAX_LENGTH) +
        ".",
    );
  }
  return tokens.map((token) => {
    const value = Number(token);
    if (!Number.isInteger(value)) throw new Error('"' + token + '" is not a whole number.');
    if (Math.abs(value) > MAX_VALUE) {
      throw new Error(
        '"' + token + '" is outside -' + String(MAX_VALUE) + " to " + String(MAX_VALUE) + ".",
      );
    }
    return value;
  });
}

/** Reads the window size and checks it fits inside the list. */
export function parseWindow(numsRaw: string, kRaw: string): { nums: number[]; k: number } {
  const nums = parseNumbers(numsRaw);
  const text = kRaw.trim();
  if (text.length === 0) throw new Error("Type a window size.");
  const k = Number(text);
  if (!Number.isInteger(k)) throw new Error('"' + text + '" is not a whole number.');
  if (k < 1) throw new Error("The window must hold at least one number.");
  if (k > nums.length) {
    throw new Error(
      "The window is " +
        String(k) +
        " wide but the list has only " +
        String(nums.length) +
        " numbers.",
    );
  }
  return { nums, k };
}

/** Small lists with repeats and edge sizes, so a broken line shows on some input. */
export function randomValues(random: () => number): Record<string, string> {
  const length = 1 + Math.floor(random() * 8);
  const nums: number[] = [];
  for (let i = 0; i < length; i += 1) {
    nums.push(Math.floor(random() * 11) - 5);
  }
  const k = 1 + Math.floor(random() * length);
  return { nums: nums.join(", "), k: String(k) };
}
