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
  const table = Array.from({ length: m + 1 }, () => Array(n + 1).fill(""));
  for (let i = 0; i <= m; i += 1) {
    for (let j = 0; j <= n; j += 1) {
      table[i][j] = i === 0 ? j : j === 0 ? i : word1[i - 1] === word2[j - 1] ? table[i - 1][j - 1] : 1 + Math.min(table[i - 1][j], table[i][j - 1], table[i - 1][j - 1]);
      // @step row if j === n
    }
  }
  return table[m][n];
}`;

/** Function declared in SOURCE. */
export const ENTRY = "editDistance";

export const WATCH: WatchEntry[] = [
  { name: "table", expr: "table" },
  { name: "answer", expr: "table[word1.length][word2.length]" },
  { name: "rowDone", expr: "i" },
];

export const NOTES: Record<string, string> = {
  row: "Row {rowDone} is filled from left to right. Each cell takes the cheapest of delete, insert or replace, or copies the diagonal when the letters match. The bottom-right cell is {answer} so far.",
};

/**
 * The structures this walk keeps: the table of prefix distances and the answer
 * taken from its bottom-right corner. Both are on screen.
 */
export const STATE: StateEntry[] = [
  { name: "table", kind: "grid", view: "table" },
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
    return { args: [word1, word2], format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
