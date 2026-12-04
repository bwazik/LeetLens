/**
 * 56, approach one: sort by start, then sweep once.
 *
 * After sorting, each interval either starts past the end of the last merged one
 * (so it opens a new one) or starts at or before it (so it stretches that end).
 * The intervals row is the canvas, the merged row sits on the rail, and the end
 * value shows how far the last merged interval reaches.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { VIEWS, LAYOUT } from "./views";
import { parseIntervals, INPUT_INTERVALS } from "./input";
import { formatText as format } from "../../lib/format";

export const SOURCE = `function mergeIntervals(intervals) {
  const merged = [];
  let end = -1;
  intervals.sort((a, b) => a[0] - b[0]);
  for (let at = 0; at < intervals.length; at += 1) {
    const start = intervals[at][0];
    const stop = intervals[at][1];
    if (start > end) {
      merged.push([start, stop]);
      // @step open
    } else {
      merged[merged.length - 1][1] = Math.max(end, stop);
      // @step stretch
    }
    end = merged[merged.length - 1][1];
    // @step end
  }
  return merged.map((pair) => pair[0] + "," + pair[1]).join(" ");
}`;

/** Function declared in SOURCE. */
export const ENTRY = "mergeIntervals";

export const WATCH: WatchEntry[] = [
  { name: "intervals", expr: 'intervals.map((pair) => pair[0] + "," + pair[1])' },
  { name: "merged", expr: 'merged.map((pair) => pair[0] + "," + pair[1])' },
  { name: "end", expr: "end" },
  { name: "at", expr: "at" },
  { name: "cellIndex", expr: "merged.length - 1" },
  {
    name: "cellText",
    expr: 'merged.length > 0 ? merged[merged.length - 1][0] + "," + merged[merged.length - 1][1] : ""',
  },
];

export const NOTES: Record<string, string> = {
  open: "Interval {at} starts after the old end, {end}, so it opens a new merged interval: cell {cellIndex} of merged now reads {cellText}. End catches up on the next beat.",
  stretch:
    "Interval {at} starts at or before the old end, {end}, so cell {cellIndex} of merged stretches to {cellText}. End catches up on the next beat.",
  end: "end is now {end}, the furthest point the last merged interval reaches.",
};

/**
 * The structures this walk keeps: the sorted intervals, the merged answer and the
 * end value. Every one of them is on screen.
 */
export const STATE: StateEntry[] = [
  { name: "intervals", kind: "row", view: "intervals" },
  { name: "merged", kind: "row", view: "merged" },
  { name: "end", kind: "scalar", view: "end" },
];

export function buildPlan(intervalsText: string = INPUT_INTERVALS): Plan {
  const intervals = parseIntervals(intervalsText);

  const { trace } = runProgram({
    title: "56. Merge Intervals",
    input: intervalsText,
    source: SOURCE,
    entry: ENTRY,
    args: [intervals],
    watch: WATCH,
    notes: NOTES,
    context: {},
    format,
  });

  return toPlan(trace, {
    id: "merge-intervals-56",
    views: VIEWS,
    layout: LAYOUT,
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "sort-merge",
  label: "Sort and Merge in One Sweep",
  summary:
    "Sort the intervals by start, then walk them once: an interval that starts at or before the current end stretches it, otherwise it opens a new merged interval. O(n log n) time, dominated by the sort.",
  build: (values) => buildPlan(values.intervals ?? ""),
  setup: (values) => {
    const intervals = parseIntervals(values.intervals ?? "");
    return { args: [intervals], context: {}, format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
