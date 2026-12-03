/** Typed input for 33: the rotated array and the target, comma separated. */
export const INPUT_NUMS = "4, 5, 6, 7, 0, 1, 2";
export const INPUT_TARGET = "0";

/** Caps that keep the range, and the walk, short enough to watch. */
export const MAX_NUMS = 10;

export function parseNums(raw: string): number[] {
  const parts = raw
    .replace(/[[\]]/g, " ")
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  if (parts.length === 0) throw new Error("Type the numbers separated by commas.");
  if (parts.length > MAX_NUMS) {
    throw new Error(
      "That is " + String(parts.length) + " numbers; the picture holds " + String(MAX_NUMS) + ".",
    );
  }
  const nums = parts.map((part) => {
    const value = Number(part);
    if (!Number.isInteger(value)) throw new Error('"' + part + '" is not a whole number.');
    return value;
  });
  const seen = new Set<number>();
  for (const value of nums) {
    if (seen.has(value)) {
      throw new Error("Every number has to be different; " + String(value) + " repeats.");
    }
    seen.add(value);
  }
  let drops = 0;
  for (let i = 0; i + 1 < nums.length; i += 1) {
    if (nums[i] > nums[i + 1]) drops += 1;
  }
  if (drops > 1 || (drops === 1 && nums[0] < nums[nums.length - 1])) {
    throw new Error("This has to be a sorted array that was rotated, so it drops exactly once.");
  }
  return nums;
}

export function parseTarget(raw: string): number {
  const value = Number(raw.trim());
  if (!Number.isInteger(value)) throw new Error("The target has to be a whole number.");
  return value;
}

/** A sorted run of distinct numbers, rotated by a random amount. */
export function randomValues(random: () => number): Record<string, string> {
  const length = 4 + Math.floor(random() * 6);
  const start = 1 + Math.floor(random() * 20);
  const nums: number[] = [];
  for (let i = 0; i < length; i += 1) nums.push(start + i * 2);
  const cut = Math.floor(random() * length);
  const rotated = nums.slice(cut).concat(nums.slice(0, cut));
  const pick = random() < 0.7 ? rotated[Math.floor(random() * length)] : 1000;
  return { nums: rotated.join(", "), target: String(pick) };
}
