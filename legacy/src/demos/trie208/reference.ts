/**
 * The answer 208 should produce, worked out a different way: keep the words in a
 * plain Set, and answer each query by asking the set and by asking whether any
 * stored word starts with it. No trie, no path walking.
 */
import { parseQueries, parseWords } from "./input";

export function expectedAnswers(wordsText: string, queriesText: string): string {
  const stored = parseWords(wordsText).map((word) => word.join(""));
  const queries = parseQueries(queriesText).map((word) => word.join(""));
  const answers = queries.map((query) => stored.includes(query));
  return answers.map((value) => String(value)).join(",");
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const expected = expectedAnswers(values.words ?? "", values.queries ?? "");
  const said = result.replace(/\s+/g, " ").trim();
  if (said !== expected) return "said " + said + ", but the words say " + expected;
  return null;
}
