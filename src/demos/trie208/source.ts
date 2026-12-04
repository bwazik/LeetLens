/**
 * 208, the one approach: put the words in, then ask the trie questions.
 *
 * The beat is one letter at a time, because the point of a trie is that a letter
 * already on the path is free: the second word only pays for what it adds. Every
 * node knows its parent, so the picture is the tree the code built, siblings and
 * all, rather than the order the letters happened to be added in.
 *
 * The two questions are kept apart: `search` asks whether a whole word is stored,
 * `startsWith` asks whether any stored word begins with the prefix, which is the
 * distinction the problem exists for.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function buildTrie(words, searches, prefixes) {
  const root = { ch: '', parent: -1, ends: false, kids: {} };
  const nodes = [root];
  const answers = [];
  let last = true;
  for (const word of words) {
    let node = root;
    let fresh = 0;
    let shared = 0;
    for (const ch of word) {
      const made = node.kids[ch] === undefined;
      if (made) {
        node.kids[ch] = { ch: ch, parent: nodes.indexOf(node), ends: false, kids: {} };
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
  for (const query of searches) {
    let node = root;
    let onPath = true;
    for (const ch of query) {
      node = node.kids[ch];
      if (node === undefined) {
        onPath = false;
        break;
      }
    }
    const answer = onPath && node.ends;
    last = answer;
    answers.push('search "' + query.join('') + '" = ' + String(answer));
    // @step search
  }
  for (const prefix of prefixes) {
    let node = root;
    let onPath = true;
    for (const ch of prefix) {
      node = node.kids[ch];
      if (node === undefined) {
        onPath = false;
        break;
      }
    }
    last = onPath;
    answers.push('startsWith "' + prefix.join('') + '" = ' + String(onPath));
    // @step prefix
  }
  return answers.join(', ');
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
    expr: "typeof word !== 'undefined' ? word.join('') : 'none'",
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
  {
    name: "prefixy",
    expr: "typeof node === 'undefined' ? 'the path runs out before the last letter' : 'every letter of it is on a path, whatever that path ends with'",
  },
  {
    name: "answer",
    expr: "String(last)",
  },
  {
    name: "asked",
    expr: "typeof query !== 'undefined' ? query.join('') : typeof prefix !== 'undefined' ? prefix.join('') : 'none'",
  },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  letter: "{word}: letter {letter}{where}.",
  word: "{word} is in the trie: {fresh|new node}, {shared|letter} reused.",
  search: 'Search "{asked}": {wordy}, so {answer}.',
  prefix: 'startsWith "{asked}": {prefixy}, so {answer}.',
};
