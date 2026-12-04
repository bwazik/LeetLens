/**
 * 72, approach one: fill a table of prefix distances, one row at a time.
 *
 * Cell [i][j] is the fewest edits that turn the first i letters of word1 into the
 * first j letters of word2. Each cell takes the cheapest of delete, insert or
 * replace, or copies the diagonal when the letters already match. The bottom-right
 * cell is the answer. The grid is the canvas and the answer is the scalar beside it.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { VIEWS, LAYOUT } from "./views";
import { parseWord, INPUT_WORD1, INPUT_WORD2 } from "./input";
import { formatText as format } from "../../lib/format";

export const SOURCE = `function editDistance(word1, word2) {
  const m = word1.length;
  const n = word2.length;
  const table = Array.from({ length: m + 1 }, (row, r) => Array.from({ length: n + 1 }, (cell, c) => (r === 0 ? c : c === 0 ? r : "")));
  let i = 0;
  let j = 0;
  let a = "";
  let b = "";
  let up = 0;
  let left = 0;
  let diag = 0;
  let cheapest = 0;
  let current = -1;
  // @step borders
  for (i = 1; i <= m; i += 1) {
    for (j = 1; j <= n; j += 1) {
      a = word1[i - 1];
      b = word2[j - 1];
      up = table[i - 1][j];
      left = table[i][j - 1];
      diag = table[i - 1][j - 1];
      cheapest = Math.min(up, left, diag);
      current = i * (n + 1) + j;
      if (a === b) {
        table[i][j] = diag;
        // @step match
      } else {
        table[i][j] = 1 + cheapest;
        // @step edit
      }
    }
  }
  return table[m][n];
}`;

/** Function declared in SOURCE. */
export const ENTRY = "editDistance";

export function flatOf(table: Array<Array<number | string>>): Array<number | string> {
  return table.flat();
}

export function statesOf(table: Array<Array<number | string>>, current: number): string[] {
  return table
    .flat()
    .map((cell, index) => (index === current ? "current" : cell === "" ? "water" : "land"));
}

export function contextFor() {
  return { flatOf, statesOf };
}

export const WATCH: WatchEntry[] = [
  { name: "cells", expr: "flatOf(table)" },
  { name: "cols", expr: "n + 1" },
  { name: "states", expr: "statesOf(table, current)" },
  { name: "answer", expr: 'table[m][n] === "" ? "" : table[m][n]' },
  { name: "i", expr: "i" },
  { name: "j", expr: "j" },
  { name: "a", expr: "a" },
  { name: "b", expr: "b" },
  { name: "up", expr: "up" },
  { name: "left", expr: "left" },
  { name: "diag", expr: "diag" },
  { name: "cheapest", expr: "cheapest" },
  { name: "cell", expr: "current < 0 ? -1 : table[i][j]" },
];

export const NOTES: Record<string, string> = {
  borders:
    "The first row counts inserts and the first column counts deletes: turning nothing into the other word's letters costs that many edits, so both edges are filled with 0, 1, 2 and so on.",
  match: "Cell [{i}][{j}]: {a} equals {b}, so it copies the diagonal cell and stays {cell}.",
  edit: "Cell [{i}][{j}]: {a} and {b} differ. Above is {up}, left is {left}, diagonal is {diag}, so this cell is 1 + {cheapest} = {cell}.",
};

/**
 * The structures this walk keeps: the table of prefix distances and the answer
 * taken from its bottom-right corner. Both are on screen.
 */
export const STATE: StateEntry[] = [
  { name: "cells", kind: "grid", view: "table" },
  { name: "answer", kind: "scalar", view: "answer" },
];

export function buildPlan(word1Text: string = INPUT_WORD1, word2Text: string = INPUT_WORD2): Plan {
  const word1 = parseWord(word1Text, "word1");
  const word2 = parseWord(word2Text, "word2");

  const { trace } = runProgram({
    title: "72. Edit Distance",
    input: word1 + " -> " + word2,
    source: SOURCE,
    entry: ENTRY,
    args: [word1, word2],
    watch: WATCH,
    notes: NOTES,
    context: contextFor(),
    format,
  });

  return toPlan(trace, {
    id: "edit-distance-72",
    views: VIEWS,
    layout: LAYOUT,
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "table",
  label: "A Table of Prefix Edits",
  summary:
    "Each cell is the fewest edits between two prefixes, filled from the cheapest neighbours: O(m x n) time and space.",
  build: (values) => buildPlan(values.word1 ?? "", values.word2 ?? ""),
  setup: (values) => {
    const word1 = parseWord(values.word1 ?? "", "word1");
    const word2 = parseWord(values.word2 ?? "", "word2");
    return { args: [word1, word2], context: contextFor(), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
