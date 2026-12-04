/**
 * 215, the one approach: keep the k largest in a min-heap, so the answer is the
 * root.
 *
 * A heap is an array that is also a tree, and the beats sit on the two repairs it
 * makes: a new value sifts up while it is smaller than its parent, and when the
 * heap grows past k the root leaves and the last value sifts down. The two cells
 * a repair touches are what the picture lights.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function findKthLargest(nums, k) {
  const h = [];
  let i = 0;
  let parent = 0;
  let tmp = 0;
  // @step init
  for (let n = 0; n < nums.length; n = n + 1) {
    h.push(nums[n]);
    // @step push
    i = h.length - 1;
    parent = Math.floor((i - 1) / 2);
    while (i > 0 && h[parent] > h[i]) {
      tmp = h[parent];
      h[parent] = h[i];
      h[i] = tmp;
      i = parent;
      parent = Math.floor((i - 1) / 2);
      // @step swap
    }
    if (h.length > k) {
      h[0] = h.pop();
      // @step pop
      i = 0;
      while (true) {
        const left = 2 * i + 1;
        const right = 2 * i + 2;
        let small = i;
        if (left < h.length && h[left] < h[small]) small = left;
        if (right < h.length && h[right] < h[small]) small = right;
        if (small === i) break;
        tmp = h[small];
        h[small] = h[i];
        h[i] = tmp;
        i = small;
        // @step down
      }
    }
  }
  // @step answer
  return h[0];
}`;

/** Function declared in SOURCE. */
export const ENTRY = "findKthLargest";

/** Captured at every beat: the heap, how much of it is live, and the root. */
export const WATCH: WatchEntry[] = [
  "h",
  "k",
  { name: "size", expr: "h.length" },
  { name: "at", expr: "nums[n]" },
  { name: "child", expr: "h[i]" },
  { name: "root", expr: "h.length > 0 ? h[0] : 'none'" },
  { name: "answer", expr: "beat === 'answer' ? h[0] : ''" },
  {
    name: "states",
    expr: "h.map((_, idx) => (idx === i || idx === parent ? 'compare' : ''))",
  },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  init: "Start with an empty heap. It keeps the k largest values seen so far, smallest at the root.",
  push: "{at} goes in at the end of the array, which is the next free leaf.",
  swap: "{child} is smaller than its parent, so the two trade places: the smaller value climbs.",
  pop: "The heap is now longer than k, so the root leaves and the last value takes its place.",
  down: "The value at the root is bigger than a child, so it sinks and the smaller child rises.",
  answer: "The heap holds the k largest, and its root is the smallest of them: {root}.",
};
