/**
 * 46, the one approach: build an arrangement one slot at a time, and when a slot
 * has no free number left, take the last choice back off the path and try the
 * next one.
 *
 * The beat is a finished arrangement. The taking back is what the picture shows
 * between beats - the path loses its last cell and a different number fills it -
 * so one beat per arrangement keeps the walk to six instead of eighteen.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function permute(nums) {
  const used = nums.map(() => false);
  const path = [];
  const found = [];
  // @step open
  function go() {
    if (path.length === nums.length) {
      found.push(path.slice());
      // @step record
      return;
    }
    for (let i = 0; i < nums.length; i = i + 1) {
      if (used[i]) continue;
      used[i] = true;
      path.push(nums[i]);
      go();
      path.pop();
      used[i] = false;
    }
  }
  go();
  // @step done
  return found;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "permute";

export const WATCH: WatchEntry[] = [
  { name: "path", expr: "path.slice()" },
  {
    name: "tones",
    // What changed since the arrangement before it: the cells a taking-back left
    // alone keep the letter tone, and the ones the backtrack rewrote glow. The
    // last row of `found` is this arrangement, so the row before it is the one to
    // compare with.
    expr: "path.map((value, i) => (found.length > 1 && found[found.length - 2][i] === value ? 'letter' : 'hot'))",
  },
  {
    name: "found",
    expr: "new Map(found.map((row, i) => [i + 1, row.join(',')]))",
  },
  { name: "count", expr: "found.length" },
  { name: "at", expr: "path.length === 0 ? 'nothing' : path.join(',')" },
  { name: "nums", expr: "nums.join(', ')" },
  {
    name: "total",
    expr: "nums.map((value, i) => i + 1).reduce((a, b) => a * b, 1)",
  },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  open: "{nums}: {total} arrangements to find. The path starts empty, and each slot is filled from the numbers no slot has taken.",
  record:
    "{at} is complete, so it is recorded. Every other arrangement comes from taking a number back off the path and trying a different one in that slot.",
  done: "All {count} arrangements found, and the path is empty again - which is where backtracking always ends.",
};
