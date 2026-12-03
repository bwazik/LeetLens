/**
 * 1, the one approach: one pass with a map.
 *
 * The map is the point of the drawing, so the source keeps it as a real `Map`
 * and the beats sit exactly on the three moves a reader has to see: ask the map
 * for the partner, remember the value, move on.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function twoSum(nums, target) {
  const seen = new Map();
  let i = 0;
  let need = 0;
  let found = false;
  let answer = [];
  // @step init
  while (i < nums.length) {
    need = target - nums[i];
    // @step look
    if (seen.has(need)) {
      found = true;
      answer = [seen.get(need), i];
      // @step found
      return answer;
    }
    seen.set(nums[i], i);
    // @step add
    i = i + 1;
  }
  // @step none
  return [];
}`;

/** Function declared in SOURCE. */
export const ENTRY = "twoSum";

/**
 * Captured at every beat. `states` lights the row a lookup found, one entry per
 * map row in the map's own order, so the view needs no knowledge of the
 * algorithm; `answer` is what the function is about to return.
 */
export const WATCH: WatchEntry[] = [
  "nums",
  "i",
  "need",
  "target",
  "seen",
  { name: "at", expr: "nums[i]" },
  { name: "hit", expr: "found ? seen.get(need) : -1" },
  {
    name: "states",
    expr: "[...seen.keys()].map((k) => (found && k === need ? 'hit' : ''))",
  },
  "answer",
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  init: "Start with an empty map: it will hold each value and the index it came from.",
  look: "At index {i} the value is {at}, so its partner has to be {need}. Ask the map.",
  add: "Not in the map yet, so remember {at} at index {i} and move on.",
  found: "The map already had {need} at index {hit}, so the answer is {answer}.",
  none: "Every value was remembered and no partner ever appeared.",
};
