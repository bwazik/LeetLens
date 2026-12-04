/**
 * 206, the one approach: walk the list once, pointing each node back.
 *
 * The list is a real chain of nodes, and the beats sit on the three statements
 * that matter: remember where the rest of the list is, point this node back, and
 * step both pointers forward. The drawing reads the `next` of every node at each
 * beat, so the flip is the picture.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function reverseList(head) {
  let prev = null;
  let curr = head;
  let upcoming = null;
  // @step init
  while (curr !== null) {
    upcoming = curr.next;
    // @step save
    curr.next = prev;
    // @step flip
    prev = curr;
    curr = upcoming;
    // @step move if curr !== null
    // @step done if curr === null
  }
  return prev;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "reverseList";

/**
 * Captured at every beat. `order` is the demo's own node list, passed as context,
 * so the arrays the view draws are the same nodes the algorithm is moving: the
 * values never change, only where each node points.
 */
export const WATCH: WatchEntry[] = [
  { name: "values", expr: "order.map((n) => n.value)" },
  { name: "nexts", expr: "order.map((n) => (n.next ? order.indexOf(n.next) : -1))" },
  { name: "prevIndex", expr: "prev ? order.indexOf(prev) : -1" },
  { name: "currIndex", expr: "curr ? order.indexOf(curr) : -1" },
  { name: "upcomingIndex", expr: "upcoming ? order.indexOf(upcoming) : -1" },
  // Named after the code's own pointers, so the debug table reads like the walk.
  { name: "prev", expr: "prev ? prev.value : 'null'" },
  { name: "curr", expr: "curr ? curr.value : 'null'" },
  { name: "upcoming", expr: "upcoming ? upcoming.value : 'null'" },
  {
    name: "states",
    expr: "order.map((n) => (n === curr ? 'current' : n === prev ? 'done' : ''))",
  },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  init: "Start with prev on null and curr on the head: nothing has been reversed yet.",
  save: "Remember the rest of the list in upcoming, so the chain is not lost when curr points back.",
  flip: "Point curr.next at prev. The node has not moved; only its arrow changed.",
  move: "Step forward: prev takes curr's place, and curr takes the node saved in upcoming. Both have moved one node along.",
  done: "curr has run off the end, so prev is the new head: the list now reads {prev} first.",
};
