/** Typed input for 739: a list of daily temperatures, written as "73, 74, 75".
 *  The row holds at most MAX_LENGTH days so the walk stays readable. */
export const INPUT_TEMPERATURES = "73, 74, 75, 71, 69, 72, 76, 73";

/** Thirty days is what the row holds, so longer lists are refused. */
export const MAX_LENGTH = 30;

/** The lowest and highest temperature the problem allows. */
export const MIN_TEMP = 30;
export const MAX_TEMP = 100;

/** Splits the typed list into its raw pieces. Square brackets are allowed around it. */
export function parseTokens(raw: string): string[] {
  let text = raw.trim();
  if (text.startsWith("[") && text.endsWith("]")) text = text.slice(1, -1).trim();
  if (text.length === 0) throw new Error("Type at least one temperature.");
  const parts = text.split(",").map((part) => part.trim());
  if (parts.some((part) => part.length === 0)) {
    throw new Error("There is a gap between two commas; type one temperature between each pair.");
  }
  if (parts.length > MAX_LENGTH) {
    throw new Error(
      "That is more than " +
        String(MAX_LENGTH) +
        " days; the row holds " +
        String(MAX_LENGTH) +
        ".",
    );
  }
  return parts;
}

/** Turns the typed list into real whole numbers, each within the allowed range. */
export function parseNumbers(raw: string): number[] {
  return parseTokens(raw).map((part) => {
    const value = Number(part);
    if (!Number.isInteger(value)) {
      throw new Error('"' + part + '" is not a whole number of degrees.');
    }
    if (value < MIN_TEMP || value > MAX_TEMP) {
      throw new Error(
        "Each temperature must be from " + String(MIN_TEMP) + " to " + String(MAX_TEMP) + ".",
      );
    }
    return value;
  });
}

/** Small lists with repeats and the edge temperatures, so a broken line shows up. */
export function randomValues(random: () => number): Record<string, string> {
  const length = 1 + Math.floor(random() * 10);
  const values: number[] = [];
  for (let day = 0; day < length; day += 1) {
    const roll = random();
    if (roll < 0.2 && values.length > 0) {
      values.push(values[Math.floor(random() * values.length)]);
    } else if (roll < 0.3) {
      values.push(random() < 0.5 ? MIN_TEMP : MAX_TEMP);
    } else {
      values.push(MIN_TEMP + Math.floor(random() * (MAX_TEMP - MIN_TEMP + 1)));
    }
  }
  return { temperatures: values.join(", ") };
}
