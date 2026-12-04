/**
 * 933, the one approach: a queue of the pings still inside the window.
 *
 * The queue is the point. Every ping joins at the back, and every ping that has
 * fallen more than 3000 milliseconds behind the current one leaves from the
 * front - one at a time, so a departure is its own beat. What is left is the
 * count.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function recentCalls(pings) {
  const q = [];
  const counts = [];
  let t = 0;
  let count = 0;
  // @step init
  for (let k = 0; k < pings.length; k = k + 1) {
    t = pings[k];
    q.push(t);
    // @step arrive
    while (q.length > 0 && q[0] < t - 3000) {
      q.shift();
    }
    // @step expire if q.length < k + 1
    count = q.length;
    counts.push(count);
    // @step count if k < pings.length - 1
    // @step done if k === pings.length - 1
  }
  return counts;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "recentCalls";

/** Captured at every beat: the queue, the window it is measured against, and the answer. */
export const WATCH: WatchEntry[] = [
  "pings",
  "t",
  "count",
  "q",
  "counts",
  { name: "window", expr: "t - 3000" },
  { name: "front", expr: "q.length > 0 ? q[0] : 'none'" },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  init: "Nothing has been pinged yet, so the queue is empty.",
  arrive: "A ping at {t} joins at the back of the queue.",
  expire:
    "Anything older than {window} has left from the front, so the queue now starts at {front}.",
  count: "The queue holds {count}, so the answer is {count}: every ping inside [{window}, {t}] counts.",
  done: "Every ping has its answer: {counts}.",
};
