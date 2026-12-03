/** Typed input for 53: the numbers, comma separated. */
export const INPUT_TEXT = "-2, 1, -3, 4, -1, 2";

/** The walk has two beats per number, so seven is as long as the picture holds. */
export const MIN_NUMS = 2;
export const MAX_NUMS = 7;

export function parseNums(raw: string): number[] {
  const parts = raw
    .replace(/[[\]]/g, " ")
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  if (parts.length === 0) throw new Error("Type the numbers separated by commas.");
  if (parts.length < MIN_NUMS) {
    throw new Error("At least " + String(MIN_NUMS) + " numbers, so there is something to split.");
  }
  if (parts.length > MAX_NUMS) {
    throw new Error(
      "That is " +
        String(parts.length) +
        " numbers; the walk holds " +
        String(MAX_NUMS) +
        " and still fits in its beats.",
    );
  }
  return parts.map((part) => {
    const value = Number(part);
    if (!Number.isInteger(value)) throw new Error('"' + part + '" is not a whole number.');
    return value;
  });
}

/** A short array with at least one positive number, so the answer is not just zero. */
export function randomValues(random: () => number): Record<string, string> {
  const length = 3 + Math.floor(random() * 5);
  const nums: string[] = [];
  for (let i = 0; i < length; i += 1) nums.push(String(Math.floor(random() * 13) - 6));
  if (!nums.some((value) => Number(value) > 0)) nums[0] = "3";
  return { nums: nums.join(", ") };
}
