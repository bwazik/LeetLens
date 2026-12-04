/**
 * 125, the one approach: one pointer at each end, walking inwards, and the
 * characters that are not letters or digits are stepped over rather than copied
 * out.
 *
 * The beat is one comparison or one skip, because the skips are the part of this
 * problem that people get wrong: nothing is filtered out, the pointers just walk
 * past what does not count.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function isPalindrome(s) {
  const text = s.toLowerCase();
  const isAlnum = (ch) => (ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9');
  let l = 0;
  let r = text.length - 1;
  // @step open
  while (l < r) {
    if (!isAlnum(text[l])) {
      l = l + 1;
      // @step skip
      continue;
    }
    if (!isAlnum(text[r])) {
      r = r - 1;
      // @step skip
      continue;
    }
    if (text[l] !== text[r]) {
      // @step differ
      return false;
    }
    l = l + 1;
    r = r - 1;
    // @step same
  }
  // @step done
  return true;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "isPalindrome";

/**
 * The picture reads off `l` and `r`: a cell behind `l` or ahead of `r` has been
 * checked, a cell that is not a letter or digit is not part of the word, and the
 * two cells under the pointers are the ones being compared this beat.
 */
const TONES = `(() => {
  const isAlnum = (ch) => (ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9');
  return text.split('').map((ch, k) => {
    if (typeof l !== 'undefined' && (k === l || k === r)) return 'hot';
    if (!isAlnum(ch)) return 'out';
    if (k < l || k > r) return 'letter';
    return '';
  });
})()`;

export const WATCH: WatchEntry[] = [
  { name: "chars", expr: "text.split('')" },
  { name: "tones", expr: TONES },
  { name: "l", expr: "typeof l === 'undefined' ? 0 : l" },
  { name: "r", expr: "typeof r === 'undefined' ? 0 : r" },
  // The pointers are hidden once they have crossed: the walk is over, and two
  // labels either side of each other read as a mistake rather than an ending.
  { name: "pl", expr: "typeof l === 'undefined' || l >= r ? -1 : l" },
  { name: "pr", expr: "typeof r === 'undefined' || l >= r ? -1 : r" },
  {
    name: "at",
    expr: "typeof l === 'undefined' || l > r ? 'none' : l + ',' + r",
  },
  {
    name: "pair",
    expr: "typeof l === 'undefined' || l > r ? 'none' : text[l] + ' and ' + text[r]",
  },
  // The verdict belongs to the beat that decides it: a skip beat leaves the two
  // pointers on characters that were never compared, so reading a mismatch off
  // them would call the answer one step early.
  {
    name: "verdict",
    expr: "beat === 'differ' ? 'false' : beat === 'done' ? 'true' : 'so far'",
  },
  {
    name: "letters",
    expr: "text.split('').filter((ch) => /[a-z0-9]/.test(ch)).length",
  },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  open: "One pointer at each end: {letters|cell} to walk through, and anything that is not a letter or a digit is stepped over.",
  skip: "Not a letter or a digit, so the pointer walks past it. Nothing is copied out.",
  differ: "{pair} differ, so this is not a palindrome.",
  same: "Those two match, so both pointers move in.",
  done: "The pointers met without a mismatch, so it is a palindrome.",
};
