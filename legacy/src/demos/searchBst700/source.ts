/**
 * 700, the one approach: one comparison per node, and one branch taken.
 *
 * The point of a search tree is the branch not taken, so the beats sit on the
 * comparison and on the turn.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function searchBST(root, val) {
  let node = root;
  let comparisons = 0;
  // @step init
  while (node !== null) {
    comparisons = comparisons + 1;
    // @step compare
    if (val === node.value) {
      // @step found
      return node;
    }
    if (val < node.value) {
      node = node.left;
      // @step left
    } else {
      node = node.right;
      // @step right
    }
  }
  // @step none
  return null;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "searchBST";

/**
 * Captured at every beat. `states` is read off the tree itself: the walk so far is
 * the path the comparison rule takes, and everything outside the bounds that path
 * has established is the part of the tree this search will never touch.
 */
export const WATCH: WatchEntry[] = [
  "val",
  "comparisons",
  { name: "values", expr: "values" },
  { name: "left", expr: "left" },
  { name: "right", expr: "right" },
  { name: "rootIndex", expr: "rootIndex" },
  { name: "at", expr: "node ? node.value : 'none'" },
  {
    name: "from",
    expr: `(() => {
      const here = node ? index.get(node) : -1;
      for (let i = 0; i < values.length; i += 1) {
        if (left[i] === here || right[i] === here) return values[i];
      }
      return 'none';
    })()`,
  },
  {
    name: "states",
    expr: `(() => {
      const here = node ? index.get(node) : -1;
      const path = [];
      let lo = -Infinity;
      let hi = Infinity;
      let cur = rootIndex;
      while (cur !== -1 && cur !== here) {
        path.push(cur);
        if (val < values[cur]) {
          hi = Math.min(hi, values[cur]);
          cur = left[cur];
        } else if (val > values[cur]) {
          lo = Math.max(lo, values[cur]);
          cur = right[cur];
        } else {
          break;
        }
      }
      return values.map((v, i) =>
        i === here
          ? 'current'
          : v < lo || v > hi
            ? 'pruned'
            : path.indexOf(i) >= 0
              ? 'visited'
              : 'unvisited',
      );
    })()`,
  },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  init: "Start at the root. Every node below it is on one side of its value or the other.",
  compare: "Compare {val} with {at}. Smaller goes left, bigger goes right, equal is the answer.",
  found: "Found {at}, so the search ends here and this node's subtree is the answer.",
  left: "{val} is smaller than {from}, so the walk goes left to {at}. Everything on the right of {from} is dropped.",
  right:
    "{val} is bigger than {from}, so the walk goes right to {at}. Everything on the left of {from} is dropped.",
  none: "The walk ran off the bottom of the tree, so {val} is not in it.",
};
