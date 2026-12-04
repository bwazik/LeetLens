/**
 * The answers 208 should produce, worked out a different way: keep the words in a
 * plain list, answer a search by asking whether the whole word is stored, and
 * answer startsWith by asking whether any stored word begins with the prefix. No
 * trie, no path walking.
 */
import { parsePrefixes, parseSearches, parseWords } from "./input";

export function expectedAnswers(
  wordsText: string,
  searchesText: string,
  prefixesText: string,
): string {
  const stored = parseWords(wordsText).map((word) => word.join(""));
  const answers: string[] = [];
  for (const search of parseSearches(searchesText).map((word) => word.join(""))) {
    answers.push('search "' + search + '" = ' + String(stored.includes(search)));
  }
  for (const prefix of parsePrefixes(prefixesText).map((word) => word.join(""))) {
    answers.push(
      'startsWith "' + prefix + '" = ' + String(stored.some((word) => word.startsWith(prefix))),
    );
  }
  return answers.join(", ");
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const expected = expectedAnswers(
    values.words ?? "",
    values.searches ?? "",
    values.prefixes ?? "",
  );
  const said = result.replace(/\s+/g, " ").trim();
  if (said !== expected) return "said " + said + ", but the stored words say " + expected;
  return null;
}
