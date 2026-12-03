/** Typed input for 46: the numbers to permute, comma separated. */
export const INPUT_TEXT = "1, 2, 3";

/** Every choice and every take-back is a beat, so four numbers is already 155 steps. */
export const MIN_SIZE = 1;
export const MAX_SIZE = 4;
export const SIZE = 3;

export function parseText(raw: string): number[] {
  const parts = raw
    .replace(/[[\]]/g, " ")
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  const nums = parts.map((part) => {
    const value = Number(part);
    if (!Number.isInteger(value)) throw new Error('"' + part + '" is not a whole number.');
    return value;
  });
  if (nums.length < MIN_SIZE || nums.length > MAX_SIZE) {
    throw new Error(
      "Type " + String(MIN_SIZE) + " to " + String(MAX_SIZE) + " numbers; you typed " + String(nums.length) + ".",
    );
  }
  if (new Set(nums).size !== nums.length) {
    throw new Error("Every number has to be different, or two arrangements would look the same.");
  }
  return nums;
}

/** Three different small numbers. */
export function randomValues(random: () => number): Record<string, string> {
  const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const picked: number[] = [];
  while (picked.length < SIZE) {
    const value = pool[Math.floor(random() * pool.length)];
    if (!picked.includes(value)) picked.push(value);
  }
  return { nums: picked.join(", ") };
}
