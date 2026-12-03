/**
 * 53, the one approach: split the array in half, solve both halves, and add up
 * the best run that crosses the middle. The answer for a segment is the best of
 * those three.
 *
 * The beats are the two things a segment does: a single cell is its own answer,
 * and a split segment has to walk out from the middle to find its crossing run.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function maxSubArray(nums) {
  let answer = 'so far';
  // @step open
  function best(lo, hi) {
    if (hi - lo === 1) {
      // @step leaf
      return nums[lo];
    }
    const mid = Math.floor((lo + hi) / 2);
    const left = best(lo, mid);
    const right = best(mid, hi);
    let sum = 0;
    let leftBest = -Infinity;
    let from = mid - 1;
    for (let i = mid - 1; i >= lo; i = i - 1) {
      sum = sum + nums[i];
      if (sum > leftBest) {
        leftBest = sum;
        from = i;
      }
    }
    sum = 0;
    let rightBest = -Infinity;
    let to = mid;
    for (let i = mid; i < hi; i = i + 1) {
      sum = sum + nums[i];
      if (sum > rightBest) {
        rightBest = sum;
        to = i;
      }
    }
    const crossing = leftBest + rightBest;
    // @step cross
    return Math.max(left, right, crossing);
  }
  answer = best(0, nums.length);
  // @step done
  return answer;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "maxSubArray";

/**
 * Which half each cell belongs to, and which run is the crossing one. The halves
 * are read off `mid`, so the split is the picture rather than the note.
 */
const TONES = `(() => {
  const loNow = typeof lo === 'undefined' ? 0 : lo;
  const hiNow = typeof hi === 'undefined' ? nums.length : hi;
  const midNow = typeof mid === 'undefined' ? -1 : mid;
  const fromNow = typeof from === 'undefined' ? -1 : from;
  const toNow = typeof to === 'undefined' ? -1 : to;
  return nums.map((value, k) => {
    if (k < loNow || k >= hiNow) return 'out';
    if (k >= fromNow && k <= toNow) return 'hot';
    if (midNow >= 0 && k >= midNow) return 'bracket';
    return 'letter';
  });
})()`;

export const WATCH: WatchEntry[] = [
  { name: "nums", expr: "nums.slice()" },
  { name: "tones", expr: TONES },
  {
    name: "at",
    expr: "typeof lo === 'undefined' ? nums.join(', ') : nums.slice(lo, hi).join(', ')",
  },
  {
    name: "answer",
    expr:
      "beat === 'done' ? String(answer) : beat === 'leaf' ? String(nums[lo]) : beat === 'cross' ? String(Math.max(left, right, crossing)) : 'so far'",
  },
  { name: "left", expr: "typeof left === 'undefined' ? 0 : left" },
  { name: "right", expr: "typeof right === 'undefined' ? 0 : right" },
  { name: "crossing", expr: "typeof crossing === 'undefined' ? 0 : crossing" },
  {
    name: "window",
    expr: "typeof from === 'undefined' ? 'none' : nums.slice(from, to + 1).join(', ')",
  },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  open: "{at}: the best run is the best of the left half, the right half, or a run that crosses the middle.",
  leaf: "One cell, so {at} is the best there is.",
  cross:
    "Crossing the middle: {window} adds up to {crossing}. This segment is the best of {left}, {right} and {crossing}.",
  done: "The answer is {answer}.",
};
