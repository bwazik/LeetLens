/**
 * 684, the one approach: one set per node to begin with, and every edge either
 * merges two sets or closes a loop.
 *
 * The beat is one edge. An edge whose ends are in different sets merges them; an
 * edge whose ends are already in one set is the answer, and the walk stops there.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function findRedundantConnection(edges) {
  const n = edges.length;
  const parent = [];
  for (let i = 0; i <= n; i++) parent.push(i);
  // @step open
  const root = (x) => {
    while (parent[x] !== x) x = parent[x];
    return x;
  };
  for (const edge of edges) {
    const a = edge[0];
    const b = edge[1];
    const ra = root(a);
    const rb = root(b);
    if (ra === rb) {
      // @step cycle
      return edge;
    }
    parent[ra] = rb;
    // @step union
  }
  // @step none
  return [];
}`;

/** Function declared in SOURCE. */
export const ENTRY = "findRedundantConnection";

const LABELS = `(() => {
  const labels = [];
  for (let i = 1; i <= n; i++) labels.push(String(i));
  return labels;
})()`;

/**
 * Which set each node is in comes from `root`, which the algorithm calls anyway:
 * two nodes are in the same set when their roots are equal. Nothing is kept for
 * the drawing. Before `root` exists, every node is its own set.
 */
const ROOTS = `(() => {
  const labels = [];
  for (let i = 1; i <= n; i++) {
    let at = i;
    while (parent[at] !== at) at = parent[at];
    labels.push(String(at));
  }
  return labels;
})()`;

/**
 * The two ends of the edge being read: in accent, or in the danger tone when the
 * edge closes a loop.
 */
const STATES = `(() => {
  const labels = [];
  const closes = typeof ra !== 'undefined' && ra === rb;
  for (let i = 1; i <= n; i++) {
    if (typeof a === 'undefined' || (i !== a && i !== b)) labels.push('member');
    else labels.push(closes ? 'cycle' : 'current');
  }
  return labels;
})()`;

export const WATCH: WatchEntry[] = [
  { name: "labels", expr: LABELS },
  { name: "roots", expr: ROOTS },
  { name: "states", expr: STATES },
  { name: "parents", expr: "parent.map(String)" },
  { name: "n", expr: "n" },
  { name: "edge", expr: "typeof a === 'undefined' ? 'none' : a + '-' + b" },
  { name: "sets", expr: "new Set(" + ROOTS + ").size" },
  {
    name: "setsLeft",
    expr:
      "(() => { const left = new Set(" +
      ROOTS +
      ").size; return left === 1 ? '1 set left' : left + ' sets left'; })()",
  },
  { name: "set", expr: "typeof ra === 'undefined' ? 'none' : ra" },
  { name: "at", expr: "typeof a === 'undefined' ? 0 : a" },
  { name: "bt", expr: "typeof b === 'undefined' ? 0 : b" },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  open: "{n} nodes and {n} edges, so one edge must close a loop. Each node starts in its own set: {sets} sets.",
  union:
    "Edge {edge}: its ends are in different sets, so the two sets become one. Sets left: {sets}.",
  cycle:
    "Edge {edge}: both ends are already in set {set}, so this edge closes a loop - it is the answer.",
  none: "No edge closed a loop, so the graph is a tree and the answer is empty.",
};
