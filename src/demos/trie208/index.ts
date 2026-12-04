/**
 * 208. Implement Trie (Prefix Tree) - one approach, so no chip row.
 *
 * The trie view is new here; what it exists for is the shared prefix: two words
 * that start the same way share the path, so the second one costs only the letters
 * it adds. The picture is the tree the code builds, so siblings sit side by side
 * and every node has exactly one parent.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import {
  INPUT_PREFIXES,
  INPUT_SEARCHES,
  INPUT_WORDS,
  parsePrefixes,
  parseSearches,
  parseWords,
  randomValues,
} from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";

function showAnswers(value: unknown): string {
  return String(value);
}

export function buildPlan(
  wordsText: string = INPUT_WORDS,
  searchesText: string = INPUT_SEARCHES,
  prefixesText: string = INPUT_PREFIXES,
): Plan {
  const words = parseWords(wordsText);
  const searches = parseSearches(searchesText);
  const prefixes = parsePrefixes(prefixesText);
  const input =
    words.map((word) => word.join("")).join(", ") +
    "; search " +
    searches.map((word) => word.join("")).join(", ") +
    (prefixes.length > 0
      ? "; startsWith " + prefixes.map((word) => word.join("")).join(", ")
      : "");

  const { trace } = runProgram({
    title: "208. Implement Trie (Prefix Tree)",
    input,
    source: SOURCE,
    entry: ENTRY,
    args: [words, searches, prefixes],
    watch: WATCH,
    notes: NOTES,
    format: showAnswers,
  });

  return toPlan(trace, {
    id: "implement-trie-208",
    views: VIEWS,
    layout: LAYOUT,
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "build",
  label: "One Node per Letter",
  summary:
    "Walk each word from the root, adding a node only where the path is missing, so a shared prefix is paid for once: O(letters).",
  build: (values) =>
    buildPlan(values.words ?? "", values.searches ?? "", values.prefixes ?? ""),
  setup: (values) => ({
    args: [
      parseWords(values.words ?? ""),
      parseSearches(values.searches ?? ""),
      parsePrefixes(values.prefixes ?? ""),
    ],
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
      placeholder: "apple, app",
      wide: true,
    },
    {
      name: "searches",
      label: "search",
      hint: "whole word",
      value: INPUT_SEARCHES,
      placeholder: "app",
    },
    {
      name: "prefixes",
      label: "starts with",
      hint: "prefix",
      value: INPUT_PREFIXES,
      placeholder: "app",
    },
  ],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
