/**
 * 217, the one approach: one pass with a set.
 *
 * A set is the whole idea here, so the source keeps it as a real `Set` and the
 * beats sit on the two moves a reader has to see: ask the set whether it already
 * holds this value, and if not, put it in.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function containsDuplicate(nums) {
  const seen = new Set();
  let i = 0;
  let at = 0;
  // @step init
  while (i < nums.length) {
    at = nums[i];
    // @step look
    if (seen.has(at)) {
      // @step found
      return true;
    }
    seen.add(at);
    // @step add
    i = i + 1;
  }
  // @step none
  return false;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "containsDuplicate";

/**
 * Captured at every beat. `states` lights the member a lookup found, one entry
 * per set row in the set's own order, so the view needs no knowledge of the
 * algorithm; `answer` is what the function is about to return.
 */
export const WATCH: WatchEntry[] = [
  "nums",
  "i",
  "at",
  "seen",
  {
    // A row lights when a lookup found it. The lookup runs before this index is
    // added, so the set still holds one member per index walked - its size equals
    // `i`. Without that test, the member just added would light as well.
    name: "states",
    expr: "[...seen].map((m) => (seen.has(at) && seen.size === i && m === at ? 'hit' : ''))",
  },
  { name: "answer", expr: "seen.has(at) ? true : false" },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  init: "Start with an empty set: it will hold every value seen so far, each one once.",
  look: "At index {i} the value is {at}. Ask the set whether it already holds {at}.",
  add: "{at} was not in the set, so put it in and move on.",
  found: "The set already held {at}, so a value repeats and the answer is {answer}.",
  none: "Every value was new and the walk ended, so nothing repeats: {answer}.",
};
