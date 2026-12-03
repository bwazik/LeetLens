/** Typed input for 208: the words to put in the trie, and the queries to ask it. */
export const INPUT_WORDS = "app, apple";
export const INPUT_QUERIES = "app, appl";

/** Caps that keep a typed trie, and its walk, short enough to watch. */
export const MAX_WORDS = 3;
export const MAX_LETTERS = 6;
export const MAX_NODES = 10;

function letters(raw: string, what: string): string[] {
  const text = raw.trim().toLowerCase();
  if (!/^[a-z]+$/.test(text)) throw new Error('"' + text + '" is not letters only.');
  if (text.length > MAX_LETTERS) {
    throw new Error(
      "That " +
        what +
        " is " +
        String(text.length) +
        " letters; keep it to " +
        String(MAX_LETTERS) +
        ".",
    );
  }
  return text.split("");
}

/** "app, apple" or "app apple" -> one letter list per word. */
export function parseWords(raw: string): string[][] {
  const parts = raw
    .replace(/[[\]",]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) throw new Error("Type at least one word, like app.");
  if (parts.length > MAX_WORDS) {
    throw new Error(
      "That is " + String(parts.length) + " words; the picture holds " + String(MAX_WORDS) + ".",
    );
  }
  const words = parts.map((part) => letters(part, "word"));
  const seen = new Set(words.map((word) => word.join("")));
  if (seen.size !== words.length) throw new Error("The same word is typed twice.");
  return words;
}

/** The queries are all searches for a word that may or may not be in the trie. */
export function parseQueries(raw: string): string[][] {
  const parts = raw
    .replace(/[[\]",]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) throw new Error("Type at least one query, like appl.");
  const queries = parts.map((part) => letters(part, "query"));
  const total = queries.reduce((count, word) => count + word.length, 0);
  if (total > MAX_NODES) {
    throw new Error("Those queries are too long for the picture.");
  }
  return queries;
}

/** A valid random input, from the same bounds the parser enforces. */
export function randomValues(random: () => number): Record<string, string> {
  const pool = "abcde".split("");
  const pick = (length: number) =>
    Array.from({ length }, () => pool[Math.floor(random() * pool.length)]).join("");
  const first = pick(2 + Math.floor(random() * 3));
  const second = first.slice(0, 2) + pick(1 + Math.floor(random() * 2));
  return { words: first + ", " + second, queries: first.slice(0, 3) };
}
