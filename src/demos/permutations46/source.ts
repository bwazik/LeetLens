/**
 * 46, the one approach: build an arrangement one slot at a time, and when a slot
 * has no free number left, take the last choice back off the path and try the
 * next one.
 *
 * Every choice, every finished arrangement and every taking back is a beat, so the
 * backtrack is on screen rather than implied. That is why the numbers are capped at
 * four: three numbers walk 39 steps, four walk 155.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function permute(nums) {
  const used = nums.map(() => false);
  const path = [];
  const found = [];
  let taken = 0;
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
      // @step choose
      go();
      taken = path.pop();
      used[i] = false;
      // @step undo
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
    // The number just chosen glows, a finished arrangement glows whole, and what was
    // chosen earlier keeps the letter tone.
    expr: "path.map((value, i) => (beat === 'record' || (beat === 'choose' && i === path.length - 1) ? 'hot' : 'letter'))",
  },
  {
    name: "found",
    expr: "new Map(found.map((row, i) => [i + 1, row.join(',')]))",
  },
  { name: "count", expr: "found.length" },
  {
    name: "mapStates",
    expr: "Array.from(found.keys()).map(() => (beat === 'done' ? 'hit' : ''))",
  },
  { name: "at", expr: "path.length === 0 ? 'nothing' : path.join(',')" },
  { name: "free", expr: "nums.filter((value, i) => !used[i]).join(', ') || 'none'" },
  { name: "pick", expr: "path.length === 0 ? 'none' : path[path.length - 1]" },
  { name: "taken", expr: "taken" },
  { name: "nums", expr: "nums.join(', ')" },
  {
    name: "total",
    expr: "nums.map((value, i) => i + 1).reduce((a, b) => a * b, 1)",
  },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  open: "{nums}: {total|arrangement} to find. The path starts empty, and each slot is filled from the numbers no slot has taken.",
  choose: "{pick} goes on the path, which is now {at}. Still free: {free}.",
  record:
    "{at} has every slot filled, so it is an arrangement: record it.",
  undo: "Take {taken} back off the path, which is {at} again, and put it back among the free numbers: {free}. Then try the next free number in that slot.",
  done: "All {count|arrangement} found, and the path is empty again - which is where backtracking always ends.",
};
