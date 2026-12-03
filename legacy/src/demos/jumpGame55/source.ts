/**
 * 55, the one approach: carry the furthest index reached so far.
 *
 * The beat is one cell, because the greedy idea is one line: the reach is the
 * best of itself and this cell's own jump. A cell past the reach means the walk
 * stops there, and no jump can bring it back.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function canJump(nums) {
  let reach = 0;
  // @step open
  for (let i = 0; i < nums.length; i++) {
    if (i > reach) {
      // @step stuck
      return false;
    }
    reach = Math.max(reach, i + nums[i]);
    // @step step
  }
  // @step done
  return true;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "canJump";

/**
 * One tone per cell: behind the walk, within the reach, or past it. The cell the
 * walk is standing on is not a tone at all - the pointer on it lights it.
 */
const TONES = `(() => {
  return nums.map((value, index) => {
    if (typeof i !== 'undefined' && index < i) return 'out';
    if (index <= reach) return 'letter';
    return 'bracket';
  });
})()`;

/** Where the reach pointer sits: the furthest cell that exists. */
const REACH_AT = `Math.min(reach, nums.length - 1)`;

export const WATCH: WatchEntry[] = [
  { name: "nums", expr: "nums" },
  { name: "tones", expr: TONES },
  { name: "at", expr: "typeof i === 'undefined' ? -1 : i" },
  { name: "atText", expr: "typeof i === 'undefined' ? 'done' : i" },
  { name: "reachAt", expr: REACH_AT },
  { name: "reach", expr: "reach" },
  { name: "last", expr: "nums.length - 1" },
  { name: "jump", expr: "typeof i === 'undefined' ? 0 : nums[i]" },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  open: "reach = 0. From the first cell the walk can only count on getting as far as index 0, and every cell past that is a hope until a jump proves it.",
  step: "{at} jumps {jump}, so the furthest index the walk can count on is {reach}.",
  stuck:
    "Index {at} is past the furthest reach ({reach}), so the walk stops here and the end can never be reached.",
  done: "The furthest reach ({reach}) is at or past the last index ({last}), so the end is reachable.",
};
