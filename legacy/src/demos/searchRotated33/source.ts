/**
 * 33, the one approach: binary search, with one extra question at every step -
 * which half of the range is the still-sorted one.
 *
 * The beat is the answer to that question, then the discard, so the rotation is
 * visible as a half that is in order rather than as a rule in the note.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function search(nums, target) {
  let lo = 0;
  let hi = nums.length - 1;
  // @step open
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (nums[mid] === target) {
      // @step found
      return mid;
    }
    const leftSorted = nums[lo] <= nums[mid];
    // @step half
    if (leftSorted) {
      if (target >= nums[lo] && target < nums[mid]) hi = mid - 1;
      else lo = mid + 1;
    } else {
      if (target > nums[mid] && target <= nums[hi]) lo = mid + 1;
      else hi = mid - 1;
    }
    // @step shrink
  }
  // @step none
  return -1;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "search";

/**
 * The picture reads off the range and the halves: a cell outside [lo, hi] has
 * been discarded, the half that is still in order carries the letter tone, and
 * the cell at mid is the one being read.
 */
const TONES = `(() => {
  return nums.map((value, k) => {
    if (k < lo || k > hi) return 'out';
    if (typeof mid !== 'undefined' && k === mid) return 'hot';
    if (typeof leftSorted === 'undefined') return '';
    if (leftSorted && k <= mid) return 'letter';
    if (!leftSorted && k >= mid) return 'letter';
    return '';
  });
})()`;

/** Does the target lie in the half that is in order? */
const INSIDE = `(() => {
  if (typeof leftSorted === 'undefined') return false;
  return leftSorted
    ? target >= nums[lo] && target < nums[mid]
    : target > nums[mid] && target <= nums[hi];
})()`;

export const WATCH: WatchEntry[] = [
  "nums",
  { name: "lo", expr: "lo" },
  { name: "hi", expr: "hi" },
  { name: "mid", expr: "typeof mid === 'undefined' ? -1 : mid" },
  // The mid pointer is hidden once the range has moved past it: it belongs to the
  // half that was just thrown away.
  { name: "pmid", expr: "typeof mid === 'undefined' || mid < lo || mid > hi ? -1 : mid" },
  { name: "tones", expr: TONES },
  { name: "target", expr: "target" },
  {
    name: "halfName",
    expr: "typeof leftSorted === 'undefined' ? 'none' : leftSorted ? 'left' : 'right'",
  },
  {
    name: "where",
    expr: "typeof leftSorted === 'undefined' ? 'none' : " + INSIDE + " ? 'inside' : 'not inside'",
  },
  { name: "at", expr: "typeof mid === 'undefined' ? 'none' : String(mid)" },
  {
    name: "answer",
    expr: "typeof mid === 'undefined' ? 'so far' : nums[mid] === target ? String(mid) : lo > hi ? '-1' : 'so far'",
  },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  open: "lo = 0, hi = {hi}: the array is sorted and then rotated, so one half of every range is still in order.",
  half: "The {halfName} half is the one still in order, and {target} is {where} it, so the answer is on the other side.",
  shrink: "Half the range is gone: lo = {lo}, hi = {hi}.",
  found: "{target} is at index {at}.",
  none: "The range is empty, so {target} is not in the array: the answer is -1.",
};
