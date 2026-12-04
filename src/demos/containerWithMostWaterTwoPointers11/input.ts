/** Typed input for Container With Most Water: an array of heights. */
export const INPUT_HEIGHT = "[1,8,6,2,5,4,8,3,7]";

export function parseHeights(raw: string): number[] {
  const text = raw.trim();
  if (text.length === 0)
    throw new Error("Type an array of heights, such as [1, 8, 6, 2, 5, 4, 8, 3, 7].");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('"' + text + '" is not a valid JSON array.');
  }
  if (!Array.isArray(parsed)) throw new Error("The input must be an array of numbers.");
  if (parsed.length < 2)
    throw new Error("The array must have at least 2 heights to form a container.");
  const nums: number[] = [];
  for (const item of parsed) {
    if (typeof item !== "number" || !Number.isInteger(item)) {
      throw new Error("Every height must be an integer.");
    }
    if (item < 0) throw new Error("Heights cannot be negative.");
    nums.push(item);
  }
  return nums;
}

export function randomValues(random: () => number): Record<string, string> {
  const len = Math.floor(random() * 6) + 3;
  const nums: number[] = [];
  for (let i = 0; i < len; i += 1) {
    nums.push(Math.floor(random() * 9) + 1);
  }
  return { height: JSON.stringify(nums) };
}
