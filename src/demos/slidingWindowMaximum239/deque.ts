/**
 * 239, approach one: keep a deque of indexes whose values fall from front to back.
 *
 * Each index enters the back once and leaves once, so the walk is O(n) time with
 * O(k) space. The front of the deque is always the largest value in the window.
 * The list of numbers is the canvas, the deque of indexes is a queue beside it, and
 * the best value is a scalar.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { VIEWS, LAYOUT } from "./views";
import { parseWindow } from "./input";
import { formatText as format } from "../../lib/format";

export const SOURCE = `function maxSlidingWindow(nums, k) {
  let window = [];
  let text = "";
  let i = 0;
  let popped = -1;
  // @step open
  while (i < nums.length) {
    while (window.length > 0 && nums[window[window.length - 1]] <= nums[i]) {
      popped = window.pop();
      // @step drop
    }
    window.push(i);
    if (window[0] <= i - k) {
      window.shift();
      // @step expire
    }
    // @step add if i < k - 1
    if (i >= k - 1) {
      text = text === "" ? String(nums[window[0]]) : text + " " + String(nums[window[0]]);
      // @step emit
    }
    i += 1;
  }
  return text;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "maxSlidingWindow";

export const WATCH: WatchEntry[] = [
  { name: "nums", expr: "nums" },
  { name: "window", expr: "window" },
  { name: "best", expr: "window.length > 0 ? nums[window[0]] : popped < 0 ? 0 : nums[popped]" },
  { name: "i", expr: "i" },
  { name: "text", expr: "text" },
  { name: "size", expr: "window.length" },
  { name: "atI", expr: "nums[i]" },
  { name: "poppedValue", expr: "popped < 0 ? -1 : nums[popped]" },
  { name: "popped", expr: "popped" },
];

export const NOTES: Record<string, string> = {
  open: "Walk the list left to right. The window keeps indexes whose values fall from front to back, so the front is the largest.",
  drop: "Position {i} brings in {atI}. The back holds index {popped} with value {poppedValue}, which is not larger, so it can never be the maximum again and leaves. The deque holds {size} now.",
  expire: "Position {i}: the front index is no longer inside the window, so it leaves the front.",
  add: "Index {i} joins the back. The window is still filling, so there is no answer yet.",
  emit: "Position {i}: the front holds the largest value, {best}. Answers so far: {text}.",
};

/**
 * The structures this walk keeps: the list of numbers, the deque of indexes and the
 * best value of the window. Every one of them is on screen.
 */
export const STATE: StateEntry[] = [
  { name: "nums", kind: "row", view: "nums" },
  { name: "window", kind: "queue", view: "window" },
  { name: "best", kind: "scalar", view: "best" },
];

export function buildPlan(numsText: string, kText: string): Plan {
  const { nums, k } = parseWindow(numsText, kText);

  const { trace } = runProgram({
    title: "239. Sliding Window Maximum",
    input: numsText + " | k=" + kText,
    source: SOURCE,
    entry: ENTRY,
    args: [nums, k],
    watch: WATCH,
    notes: NOTES,
    context: {},
    format,
  });

  return toPlan(trace, {
    id: "sliding-window-maximum-239",
    views: VIEWS,
    layout: LAYOUT,
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "deque",
  label: "Keep a Deque of Indexes",
  summary:
    "A deque of indexes holds the window with values falling from front to back, so the front is the window maximum. Each index enters and leaves once: O(n) time, O(k) space.",
  build: (values) => buildPlan(values.nums ?? "", values.k ?? ""),
  setup: (values) => {
    const { nums, k } = parseWindow(values.nums ?? "", values.k ?? "");
    return { args: [nums, k], context: {}, format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
