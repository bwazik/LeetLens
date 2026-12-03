/** Typed input for 84: a list of bar heights, read as whole numbers. */
export const INPUT_HEIGHTS = "2, 1, 5, 6, 2, 3";

/** Twelve bars is what the canvas shows comfortably, so that is the longest list. */
export const MAX_LENGTH = 12;

/** Heights go from 0 up to this bound. */
export const MAX_HEIGHT = 10000;

/** Splits the typed list into text tokens, accepting an optional pair of square brackets. */
export function parseTokens(raw: string): string[] {
  const text = raw.trim().replace(/^\[/, "").replace(/\]$/, "").trim();
  if (text.length === 0) throw new Error("Type at least one bar height.");
  const parts = text.split(",").map((part) => part.trim());
  if (parts.some((part) => part.length === 0)) {
    throw new Error("There is an empty spot between two commas.");
  }
  if (parts.length > MAX_LENGTH) {
    throw new Error(
      "That is more than " +
        String(MAX_LENGTH) +
        " bars; keep the list to " +
        String(MAX_LENGTH) +
        " or fewer.",
    );
  }
  return parts;
}

/** Turns the typed list into a real array of heights, or explains what is wrong. */
export function parseNumbers(raw: string): number[] {
  return parseTokens(raw).map((token) => {
    if (!/^\d+$/.test(token)) throw new Error('"' + token + '" is not a whole number.');
    const value = Number(token);
    if (value > MAX_HEIGHT) {
      throw new Error(
        "That bar is over " +
          String(MAX_HEIGHT) +
          "; the heights go up to " +
          String(MAX_HEIGHT) +
          ".",
      );
    }
    return value;
  });
}

/** Short lists with small heights, so zeros and repeated heights show up often. */
export function randomValues(random: () => number): Record<string, string> {
  const length = 1 + Math.floor(random() * 8);
  const heights: number[] = [];
  for (let i = 0; i < length; i += 1) {
    heights.push(Math.floor(random() * 7));
  }
  return { heights: heights.join(", ") };
}
