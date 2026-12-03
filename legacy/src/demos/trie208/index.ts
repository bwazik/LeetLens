/**
 * 208. Implement Trie (Prefix Tree) - one approach, so no chip row.
 *
 * The trie view is new here; what it exists for is the shared prefix: two words
 * that start the same way share the path, so the second one costs only the letters
 * it adds.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_WORDS, INPUT_QUERIES, parseWords, parseQueries, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";

function showAnswers(value: unknown): string {
  const answers = value as boolean[];
  return "[" + answers.map((entry) => String(entry)).join(", ") + "]";
}

export function buildPlan(
  wordsText: string = INPUT_WORDS,
  queriesText: string = INPUT_QUERIES,
): Plan {
  const words = parseWords(wordsText);
  const queries = parseQueries(queriesText);
  const input =
    words.map((word) => word.join("")).join(", ") +
    "; ask " +
    queries.map((word) => word.join("")).join(", ");

  const { trace } = runProgram({
    title: "208. Implement Trie (Prefix Tree)",
    input,
    source: SOURCE,
    entry: ENTRY,
    args: [words, queries],
    watch: WATCH,
    notes: NOTES,
    format: showAnswers,
  });

  return toPlan(trace, {
    id: "implement-trie-208",
    views: VIEWS,
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "build",
  label: "one node per letter",
  summary:
    "Walk each word from the root, adding a node only where the path is missing, so a shared prefix is paid for once: O(letters).",
  build: (values) => buildPlan(values.words ?? "", values.queries ?? ""),
  setup: (values) => ({
    args: [parseWords(values.words ?? ""), parseQueries(values.queries ?? "")],
  }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "implement-trie-208",
  label: "208 · Implement Trie",
  fields: [
    {
      name: "words",
      label: "words",
      hint: "letters",
      value: INPUT_WORDS,
      placeholder: "app, apple",
      wide: true,
    },
    {
      name: "queries",
      label: "ask",
      hint: "words",
      value: INPUT_QUERIES,
      placeholder: "app, appl",
    },
  ],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
