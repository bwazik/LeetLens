/** Typed input for 55: the jumps, as whole numbers. */
export const INPUT_NUMS = "2,3,1,1,4";

/** The widest array the picture holds: one beat per cell, plus two. */
export const MAX_LENGTH = 8;

export function parseNums(raw: string): number[] {
  const parts = raw
    .replace(/[[\]]/g, " ")
    .split(/[,\s]+/)
    .filter(Boolean);
  if (parts.length === 0) throw new Error("Type the jumps, like 2,3,1,1,4.");
  if (parts.length > MAX_LENGTH) {
    throw new Error(
      "That is " + String(parts.length) + " cells; the picture holds " + String(MAX_LENGTH) + ".",
    );
  }
  return parts.map((part) => {
    const value = Number(part);
    if (!Number.isFinite(value) || !Number.isInteger(value)) {
      throw new Error('"' + part + '" is not a whole number.');
    }
    if (value < 0) throw new Error("A jump cannot be negative.");
    return value;
  });
}

export function showNums(nums: number[]): string {
  return "[" + nums.join(",") + "]";
}

/** A short row of jumps, small enough to walk in one screen. */
export function randomValues(random: () => number): Record<string, string> {
  const length = 4 + Math.floor(random() * 4);
  const nums: string[] = [];
  for (let i = 0; i < length; i += 1) nums.push(String(Math.floor(random() * 4)));
  return { nums: nums.join(",") };
}
