/**
 * Typed input for 208: the words to put in the trie, the words to search for, and
 * the prefixes to ask startsWith about.
 *
 * The problem allows 2000 letters; the picture cannot. The limits here are the
 * drawing's, and every message that hits one says so and says what the problem
 * allows, so nobody mistakes the picture for the rule.
 */
export const INPUT_WORDS = "apple";
export const INPUT_SEARCHES = "app";
export const INPUT_PREFIXES = "app";

/** Caps that keep a typed trie, and its walk, readable. */
export const MAX_WORDS = 6;
export const MAX_LETTERS = 10;
export const MAX_NODES = 24;

/** What the problem itself allows, quoted when the drawing's limit is hit. */
const PROBLEM_LETTERS = 2000;

function letters(raw: string, what: string): string[] {
  const text = raw.trim();
  if (text.length === 0) throw new Error("Type " + what + ", like app.");
  if (/[A-Z]/.test(text)) {
    throw new Error('"' + text + '" has capital letters; the problem stores lowercase letters only.');
  }
  if (!/^[a-z]+$/.test(text)) throw new Error('"' + text + '" is not letters only.');
  if (text.length > MAX_LETTERS) {
    throw new Error(
      "That " +
        what +
        " is " +
        String(text.length) +
        " letters; the drawing holds " +
        String(MAX_LETTERS) +
        " (the problem allows " +
        String(PROBLEM_LETTERS) +
        ").",
    );
  }
  return text.split("");
}

function parts(raw: string): string[] {
  return raw
    .replace(/[[\]",]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** "apple, app" -> one letter list per word. */
export function parseWords(raw: string): string[][] {
  const words = parts(raw);
  if (words.length === 0) throw new Error("Type at least one word, like apple.");
  if (words.length > MAX_WORDS) {
    throw new Error(
      "That is " + String(words.length) + " words; the drawing holds " + String(MAX_WORDS) + ".",
    );
  }
  const parsed = words.map((word) => letters(word, "word"));
  const total = parsed.reduce((count, word) => count + word.length, 1);
  if (total > MAX_NODES) {
    throw new Error(
      "Those words add up to " +
        String(total) +
        " nodes with the root; the drawing holds " +
        String(MAX_NODES) +
        ".",
    );
  }
  return parsed;
}

/** The searches: whole words that may or may not be stored. */
export function parseSearches(raw: string): string[][] {
  const searches = parts(raw);
  if (searches.length === 0) throw new Error("Type at least one word to search for, like app.");
  return searches.map((search) => letters(search, "search"));
}

/** The startsWith questions: prefixes, and none at all is allowed. */
export function parsePrefixes(raw: string): string[][] {
  return parts(raw).map((prefix) => letters(prefix, "prefix"));
}

/** A valid random input, from the same bounds the parser enforces. */
export function randomValues(random: () => number): Record<string, string> {
  const pool = "abcde".split("");
  const pick = (length: number) =>
    Array.from({ length }, () => pool[Math.floor(random() * pool.length)]).join("");
  const first = pick(2 + Math.floor(random() * 3));
  const second = first.slice(0, 2) + pick(1 + Math.floor(random() * 2));
  const third = pick(2 + Math.floor(random() * 2));
  return {
    words: first + ", " + second,
    searches: first.slice(0, 3) + ", " + third,
    prefixes: first.slice(0, 2) + ", " + third.slice(0, 1),
  };
}
