/**
 * 208, the one approach: put the words in, then ask the trie questions.
 *
 * The beat is one letter at a time, because the point of a trie is that a letter
 * already on the path is free: the second word only pays for what it adds.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function buildTrie(words, queries) {
  const root = { ch: '', parent: -1, ends: false, kids: {} };
  const nodes = [root];
  const answers = [];
  for (const word of words) {
    let node = root;
    let fresh = 0;
    let shared = 0;
    for (const ch of word) {
      const made = node.kids[ch] === undefined;
      if (made) {
        node.kids[ch] = { ch: ch, parent: nodes.length - 1, ends: false, kids: {} };
        nodes.push(node.kids[ch]);
        fresh = fresh + 1;
      } else {
        shared = shared + 1;
      }
      // @step letter
      node = node.kids[ch];
    }
    node.ends = true;
    // @step word
  }
  for (const query of queries) {
    let node = root;
    for (const ch of query) {
      node = node.kids[ch];
      if (node === undefined) break;
    }
    answers.push(node !== undefined && node.ends);
    // @step search
  }
  return answers;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "buildTrie";

/**
 * Captured at every beat. The shape of the trie is the node list itself: each node
 * knows its parent and whether a word ends there, so the picture is read off the
 * structure the algorithm is building rather than kept alongside it.
 */
const STATES = `(() => {
  const here = typeof node === 'undefined' ? -1 : nodes.indexOf(node);
  const chain = new Set();
  let at = here;
  while (at >= 0) {
    chain.add(at);
    at = nodes[at].parent;
  }
  return nodes.map((n, i) => (i === here ? 'current' : chain.has(i) ? 'path' : 'unvisited'));
})()`;

export const WATCH: WatchEntry[] = [
  { name: "chars", expr: "nodes.map((n) => n.ch)" },
  { name: "parents", expr: "nodes.map((n) => n.parent)" },
  { name: "ends", expr: "nodes.map((n) => (n.ends ? '1' : '0'))" },
  { name: "states", expr: STATES },
  { name: "letter", expr: "typeof ch === 'undefined' ? 'none' : ch" },
  {
    name: "word",
    expr: "typeof word !== 'undefined' ? word.join('') : typeof query !== 'undefined' ? query.join('') : 'none'",
  },
  {
    name: "where",
    expr: "typeof made === 'undefined' ? '' : made ? ' is a new node' : ' is already on the path'",
  },
  { name: "fresh", expr: "typeof fresh === 'undefined' ? 0 : fresh" },
  { name: "shared", expr: "typeof shared === 'undefined' ? 0 : shared" },
  { name: "at", expr: "typeof node === 'undefined' ? 'none' : nodes.indexOf(node)" },
  {
    name: "wordy",
    expr: "typeof node === 'undefined' ? 'the path runs out before the last letter' : node.ends ? 'the node it lands on ends a word' : 'the node it lands on does not end a word'",
  },
  { name: "answer", expr: "answers.length === 0 ? 'none' : answers[answers.length - 1]" },
  { name: "asked", expr: "typeof query === 'undefined' ? 'none' : query.join('')" },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  letter: "{word}: letter {letter}{where}.",
  word: "{word} is in the trie: {fresh} new nodes, {shared} letters reused.",
  search: 'Search "{asked}": {wordy}, so {answer}.',
};
