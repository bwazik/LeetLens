/**
 * The views a plan may use. A model picks from this list or stops; it never
 * invents a view. A test holds the list equal to the kinds in `src/lib/plan.ts`,
 * so a view added to the renderer shows up here or the test fails.
 */
import { STRUCTURE_KINDS, type StructureKind } from "../../src/lib/demo";

export const VIEW_KINDS = [
  "array",
  "tree",
  "graph",
  "grid",
  "groups",
  "trie",
  "queue",
  "stack",
  "heap",
  "linked",
  "map",
  "scalar",
] as const;

export type ViewKind = (typeof VIEW_KINDS)[number];

/** The beat bound per approach. Policy, not an architectural limit: do not raise it. */
export const MIN_BEATS = 3;
export const MAX_BEATS = 16;

/**
 * What each view can and cannot draw, in one line, read off `src/lib/plan.ts`.
 * The model sees these, so it stops when a problem needs more than a view gives.
 */
export const VIEW_NOTES: Record<ViewKind, string> = {
  array: "a row of cells with named pointers and per-cell tones; no second dimension",
  tree: "a binary tree with left and right children and a status per node; no n-ary trees, no weights",
  graph:
    "a layered directed graph for dependency order: nodes in columns, in-degree badges, node states; no edge weights, no cycles drawn as such, no shortest-path distances",
  grid: "a rectangular grid of cell values and states, with optional swap arcs; no weights",
  groups: "disjoint sets: nodes with a root and a state; no edges",
  trie: "a trie: one character per node, parent links, word-end marks",
  queue: "a first-in first-out list with optional stable ids",
  stack: "a last-in first-out list of strings",
  heap: "a binary heap as an array with a size; no other tree shapes",
  linked: "a singly linked list with named pointers; no doubly or cyclic drawing",
  map: "a table of key and value rows, or a set; no nested maps",
  scalar: "one labelled value",
};

/**
 * What each structure is, in one line, for the model to match against the code it
 * is about to write. The names come from `STRUCTURE_KINDS` in `src/lib/demo.ts`,
 * and a test holds this record to exactly that list.
 */
export const STRUCTURE_NOTES: Record<StructureKind, string> = {
  row: "an ordered row of cells read or written by index: the input array, the answer it fills",
  stack: "last in, first out: the code pushes and pops one end",
  queue: "first in, first out: the code adds at the back and takes from the front",
  map: "key to value lookups: a hash map, a memo, a count table",
  set: "membership only: which values have been seen",
  heap: "a binary heap with a size, its smallest or largest at the front",
  linked: "a singly linked list of nodes, each pointing at the next",
  tree: "a binary tree of nodes with children",
  grid: "a two-dimensional board of cells",
  graph: "nodes and directed edges, in dependency order",
  groups: "disjoint sets, each node with a root",
  trie: "a prefix tree, one character per node",
  scalar: "one number or word the walk reads, not a collection",
};

/**
 * The view kinds that can draw each structure. The first is the one to reach for;
 * a view kind outside its structure's list cannot show it correctly, and the state
 * gate fails the pair.
 */
export const VIEWS_FOR_STRUCTURE: Record<StructureKind, ViewKind[]> = {
  row: ["array"],
  stack: ["stack"],
  queue: ["queue"],
  map: ["map"],
  set: ["map"],
  heap: ["heap"],
  linked: ["linked"],
  tree: ["tree"],
  grid: ["grid"],
  graph: ["graph"],
  groups: ["groups"],
  trie: ["trie"],
  scalar: ["scalar"],
};

/**
 * The structures a named technique cannot do without. A proposal whose approach is
 * called a monotonic stack and declares no stack is refused before a person reads
 * it: the technique is the structure.
 */
const TECHNIQUE_NEEDS: Array<{ match: RegExp; needs: StructureKind[]; why: string }> = [
  { match: /monotonic|\bstack\b|stacked/i, needs: ["stack"], why: "a stack" },
  { match: /\bqueue\b|\bbfs\b|breadth-first/i, needs: ["queue"], why: "a queue" },
  { match: /\bheap\b|priority queue/i, needs: ["heap"], why: "a heap" },
  {
    match: /two pointers?|sliding window|\bwindow\b|binary search|\bsort(ed|ing)?\b/i,
    needs: ["row"],
    why: "the row it walks",
  },
  {
    match: /memo|dynamic programming|tabulation|\bdp\b|cache/i,
    needs: ["map", "row"],
    why: "a memo",
  },
  { match: /hash|dictionary|frequency|counting|tally/i, needs: ["map"], why: "a map" },
  { match: /linked list/i, needs: ["linked"], why: "a linked list" },
  { match: /\btrie\b|prefix tree/i, needs: ["trie"], why: "a trie" },
  { match: /\bgrid\b|matrix/i, needs: ["grid"], why: "a grid" },
  { match: /\bgraph\b/i, needs: ["graph"], why: "a graph" },
  { match: /union.find|disjoint|\bdsu\b/i, needs: ["groups"], why: "the disjoint sets" },
];

/** The structures the words of an approach promise. Empty when it names no technique. */
export function requiredStructures(text: string): Array<{ kind: StructureKind; why: string }> {
  const found: Array<{ kind: StructureKind; why: string }> = [];
  for (const rule of TECHNIQUE_NEEDS) {
    if (!rule.match.test(text)) continue;
    for (const kind of rule.needs) {
      if (!found.some((entry) => entry.kind === kind)) found.push({ kind, why: rule.why });
    }
  }
  return found;
}

/** Every structure kind, with what it is and the views that draw it: one line each. */
export function structureCatalogue(): string[] {
  return STRUCTURE_KINDS.map(
    (kind) =>
      "    " +
      kind +
      ": " +
      STRUCTURE_NOTES[kind] +
      " Drawn by the " +
      VIEWS_FOR_STRUCTURE[kind].join(" or ") +
      " view.",
  );
}
