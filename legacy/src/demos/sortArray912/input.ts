/** Typed input for 912: the numbers, comma separated. */
export const INPUT_NUMS = "5, 2, 3, 1, 4, 6, 8, 7";

/** Caps that keep the passes, and the walk, short enough to watch. */
export const MAX_NUMS = 8;
/** Below four numbers there is nothing to merge, and the walk is over in a beat. */
export const MIN_NUMS = 4;

export function parseNums(raw: string): number[] {
  const parts = raw
    .replace(/[[\]]/g, " ")
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  if (parts.length === 0) throw new Error("Type the numbers separated by commas.");
  if (parts.length < MIN_NUMS) {
    throw new Error(
      "That is " +
        String(parts.length) +
        " numbers; the walk needs at least " +
        String(MIN_NUMS) +
        " to have anything to merge.",
    );
  }
  if (parts.length > MAX_NUMS) {
    throw new Error(
      "That is " + String(parts.length) + " numbers; the picture holds " + String(MAX_NUMS) + ".",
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
