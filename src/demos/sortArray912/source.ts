/**
 * 912, the one approach: merge sort, built from the bottom up. Runs start one
 * cell long, and each round merges neighbouring pairs, so the runs double until
 * one run covers the array.
 *
 * The beat is one merge, not one comparison: the comparison loop inside a merge
 * is the part everyone can already read, and the thing worth watching is that
 * two runs that are each in order become one longer run.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function sortArray(nums) {
  const buffer = nums.slice();
  const n = nums.length;
  let width = 1;
  let merges = 0;
  // @step open
  while (width < n) {
    for (let lo = 0; lo < n; lo = lo + 2 * width) {
      const mid = Math.min(lo + width, n);
      const hi = Math.min(lo + 2 * width, n);
      if (mid < hi) {
        let i = lo;
        let j = mid;
        let dst = lo;
        while (i < mid && j < hi) {
          if (nums[i] <= nums[j]) {
            buffer[dst] = nums[i];
            i = i + 1;
          } else {
            buffer[dst] = nums[j];
            j = j + 1;
          }
          dst = dst + 1;
        }
        while (i < mid) {
          buffer[dst] = nums[i];
          i = i + 1;
          dst = dst + 1;
        }
        while (j < hi) {
          buffer[dst] = nums[j];
          j = j + 1;
          dst = dst + 1;
        }
        for (let k = lo; k < hi; k = k + 1) {
          nums[k] = buffer[k];
        }
        merges = merges + 1;
        // @step merge
      }
    }
    width = width * 2;
  }
  // @step done
  return nums;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "sortArray";

/**
 * The two runs being merged: the left one in the letter tone, the right one in
 * the bracket tone, everything else plain. Once the width has run past the end
 * of the array there is one run left, and the whole thing reads as sorted.
 */
const TONES = `(() => {
  if (width >= nums.length) return nums.map(() => 'letter');
  if (typeof lo === 'undefined') return nums.map(() => '');
  return nums.map((value, k) => {
    if (k >= lo && k < mid) return 'letter';
    if (k >= mid && k < hi) return 'bracket';
    return '';
  });
})()`;

/**
 * The scratch array holds the merge in progress. Cells outside the run being
 * built still carry the previous round's values, so they fade rather than
 * pretending to be part of this merge.
 */
const BUFTONES = `(() => {
  if (width >= nums.length) return buffer.map(() => 'letter');
  if (typeof lo === 'undefined') return buffer.map(() => 'out');
  return buffer.map((value, k) => {
    if (k >= lo && k < mid) return 'letter';
    if (k >= mid && k < hi) return 'bracket';
    return 'out';
  });
})()`;

const DONE = "typeof width === 'undefined' || width >= nums.length";

export const WATCH: WatchEntry[] = [
  { name: "nums", expr: "nums.slice()" },
  { name: "buffer", expr: "buffer.slice()" },
  { name: "tones", expr: TONES },
  { name: "buftones", expr: BUFTONES },
  // A run cannot be longer than the array: the last round doubles past its end,
  // and printing that width would claim a run the array does not have.
  {
    name: "width",
    expr: "typeof width === 'undefined' ? 1 : Math.min(width, nums.length)",
  },
  { name: "merges", expr: "typeof merges === 'undefined' ? 0 : merges" },
  { name: "lo", expr: "typeof lo === 'undefined' ? 0 : lo" },
  { name: "mid", expr: "typeof mid === 'undefined' ? 0 : mid" },
  { name: "hi", expr: "typeof hi === 'undefined' ? 0 : hi" },
  { name: "size", expr: "typeof hi === 'undefined' ? 0 : hi - lo" },
  { name: "loEnd", expr: "typeof mid === 'undefined' ? 0 : mid - 1" },
  { name: "hiEnd", expr: "typeof hi === 'undefined' ? 0 : hi - 1" },
  { name: "merged", expr: "typeof hi === 'undefined' ? '' : buffer.slice(lo, hi).join(' ')" },
  // A run can end exactly at the end of the array, where there is no cell to
  // label: those pointers are hidden rather than pinned to the last cell.
  { name: "pl", expr: DONE + " || typeof lo === 'undefined' ? -1 : lo" },
  { name: "pm", expr: DONE + " || typeof mid === 'undefined' || mid >= nums.length ? -1 : mid" },
  { name: "ph", expr: DONE + " || typeof hi === 'undefined' || hi >= nums.length ? -1 : hi" },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  open: "Merge sort from the bottom: runs of {width} cell are merged in pairs, and the runs double each round.",
  merge:
    "Cells {lo} to {loEnd} and {mid} to {hiEnd} merge into {size|cell} in order: {merged}.",
  done: "One run covers the whole array after {merges} merges.",
};
