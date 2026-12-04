/** Typed input for 56: a list of intervals written as "start,end" pairs separated by spaces. */
export const INPUT_INTERVALS = "1,3 2,6 8,10 15,18";

/** Eight pairs is what the row can draw without crowding. */
export const MAX_PAIRS = 8;

/** Values stay between 0 and 99 so the number line in the drawing stays readable. */
export const MAX_VALUE = 99;

export function parseTokens(raw: string): string[] {
  return raw
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0);
}

export function parseNumbers(raw: string): number[] {
  const text = raw.trim();
  if (text.length === 0) throw new Error("Type a number.");
  return text.split(",").map((part) => {
    const piece = part.trim();
    const value = Number(piece);
    if (piece.length === 0 || !Number.isInteger(value)) {
      throw new Error('"' + piece + '" is not a whole number.');
    }
    if (value < 0) throw new Error("Values cannot be negative.");
    if (value > MAX_VALUE) {
      throw new Error("Values stay at " + String(MAX_VALUE) + " or below.");
    }
    return value;
  });
}

export function parseIntervals(raw: string): number[][] {
  const tokens = parseTokens(raw);
  if (tokens.length === 0) throw new Error("Type at least one interval, like 1,3 2,6.");
  if (tokens.length > MAX_PAIRS) {
    throw new Error("Use at most " + String(MAX_PAIRS) + " intervals so the drawing fits.");
  }
  return tokens.map((token) => {
    const pair = token.split(",");
    if (pair.length !== 2) {
      throw new Error('"' + token + '" is not a start,end pair.');
    }
    const [start, end] = parseNumbers(token);
    if (start > end) {
      throw new Error('"' + token + '" ends before it starts.');
    }
    return [start, end];
  });
}

/** Small lists with overlaps, touching ends and repeats, so a broken comparison shows. */
export function randomValues(random: () => number): Record<string, string> {
  const count = 1 + Math.floor(random() * 6);
  const pairs: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const start = Math.floor(random() * 20);
    const length = Math.floor(random() * 6);
    pairs.push(String(start) + "," + String(start + length));
  }
  return { intervals: pairs.join(" ") };
}
