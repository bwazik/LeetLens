/** Typed input for 912: the numbers, comma separated. */
export const INPUT_NUMS = "5, 2, 3, 1, 4, 6, 8, 7";

/** The picture holds this many cells; LeetCode's own limit is 5 * 10^4. */
export const MAX_NUMS = 16;
/** One number is already sorted, and the walk says so in two beats. */
export const MIN_NUMS = 1;

export function parseNums(raw: string): number[] {
  const parts = raw
    .replace(/[[\]]/g, " ")
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  if (parts.length === 0) throw new Error("Type the numbers separated by commas.");
  if (parts.length < MIN_NUMS) {
    throw new Error("Type at least one number.");
  }
  if (parts.length > MAX_NUMS) {
    throw new Error(
      "That is " +
        String(parts.length) +
        " numbers; the picture holds " +
        String(MAX_NUMS) +
        ", though the problem allows 50,000.",
    );
  }
  return parts.map((part) => {
    const value = Number(part);
    if (!Number.isInteger(value)) throw new Error('"' + part + '" is not a whole number.');
    return value;
  });
}

/** Random numbers, small enough to read, with repeats so the merge is not a shuffle. */
export function randomValues(random: () => number): Record<string, string> {
  const length = 4 + Math.floor(random() * 5);
  const nums: string[] = [];
  for (let i = 0; i < length; i += 1) nums.push(String(1 + Math.floor(random() * 9)));
  return { nums: nums.join(", ") };
}
