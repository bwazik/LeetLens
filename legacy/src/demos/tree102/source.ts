/**
 * The measured source for 102. Binary Tree Level Order Traversal.
 *
 * The demo builds a real node graph from a LeetCode-style level-order array and
 * runs the object algorithm in SOURCE on it; the parallel arrays the tree view
 * draws are computed at capture time from that same graph.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function levelOrder(root) {
  const levels = [];
  if (!root) return levels;
  const queue = [root];
  let level = [];
  // @step push-root
  let remaining = 1;
  while (queue.length > 0) {
    const node = queue.shift();
    level.push(node.value);
    // @step pop
    remaining = remaining - 1;
    if (node.left) queue.push(node.left);
    if (node.right) queue.push(node.right);
    // @step push-children if node.left || node.right
    if (remaining === 0) {
      levels.push(level);
      level = [];
      remaining = queue.length;
      // @step close-level
    }
  }
  // @step done
  return levels;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "levelOrder";

/**
 * Which nodes are queued, popped or current is a fact about node identity, so
 * `status` walks the graph: a node is popped when it is out of the queue and its
 * parent has been popped. Values alone would confuse two nodes that hold the
 * same number.
 */
const STATUS = `(() => {
  const queued = new Set(queue);
  const poppedCount = levels.reduce((total, lvl) => total + lvl.length, 0) + level.length;
  // Nodes leave the queue in breadth-first order, so the first poppedCount nodes
  // of that order are the ones already popped. Values play no part.
  const order2 = [];
  const pending = [root];
  while (pending.length > 0) {
    const n = pending.shift();
    order2.push(n);
    if (n.left) pending.push(n.left);
    if (n.right) pending.push(n.right);
  }
  const popped = new Set(order2.slice(0, poppedCount));
  const current = beat === "pop" ? node : null;
  return order.map((n) =>
    n === current ? "current" : popped.has(n) ? "visited" : queued.has(n) ? "queued" : "unvisited",
  );
})()`;

/** Captured at every beat; the drawing-only values come from the algorithm's
 *  own variables plus the flattened tree the demo passes as context. */
export const WATCH: WatchEntry[] = [
  "level",
  "levels",
  "remaining",
  { name: "values", expr: "values" },
  { name: "left", expr: "left" },
  { name: "right", expr: "right" },
  { name: "root", expr: "index.get(root)" },
  { name: "queue", expr: "queue.map((n) => n.value)" },
  { name: "queueIds", expr: "queue.map((n) => 'n' + index.get(n))" },
  { name: "status", expr: STATUS },
  { name: "rootValue", expr: "root.value" },
  { name: "popped", expr: "typeof node === 'undefined' ? undefined : node.value" },
  {
    name: "pushed",
    expr: "node ? [node.left, node.right].filter(Boolean).map((n) => n.value) : []",
  },
  { name: "closed", expr: "levels.length > 0 ? levels[levels.length - 1] : []" },
  { name: "queueCount", expr: "queue.length" },
  {
    name: "result",
    expr: "'[' + levels.map((l) => '[' + l.join(', ') + ']').join(', ') + ']'",
  },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  "push-root": "Start: push the root {rootValue}.",
  pop: "Pop {popped} from the front: level = {level}.",
  "push-children": "{popped} has children {pushed}: push them at the back.",
  "close-level": "Level done: {closed}. Queue now holds {queueCount}.",
  done: "Done: {result}.",
};
