/**
 * 3, the one approach: a window that only ever grows at the right and slides its
 * left edge past a repeat. Each character is remembered with the index it was
 * last seen at, so the jump is one lookup rather than a search.
 *
 * The beats are the two things that happen to the window: it grows by one, or its
 * left edge jumps because the character arriving is already inside it.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function lengthOfLongestSubstring(s) {
  const last = new Map();
  let l = 0;
  let best = 0;
  // @step open
  for (let r = 0; r < s.length; r = r + 1) {
    const ch = s[r];
    if (last.has(ch) && last.get(ch) >= l) {
      l = last.get(ch) + 1;
      // @step shrink
    }
    last.set(ch, r);
    best = Math.max(best, r - l + 1);
    // @step grow
  }
  // @step done
  return best;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "lengthOfLongestSubstring";

/**
 * The window is the part of the string that counts: inside it is the substring
 * with no repeat, before the left edge is what the window has slid past, and
 * after the right edge has not been read yet.
 */
const TONES = `(() => {
  const lNow = typeof l === 'undefined' ? 0 : l;
  const rNow = typeof r === 'undefined' ? -1 : r;
  return s.split('').map((ch, k) => {
    if (k < lNow) return 'out';
    if (k <= rNow) return 'letter';
    return '';
  });
})()`;

export const WATCH: WatchEntry[] = [
  { name: "chars", expr: "s.split('')" },
  { name: "tones", expr: TONES },
  { name: "seen", expr: "last" },
  {
    name: "states",
    expr: "s.split('').filter((ch, k, all) => all.indexOf(ch) === k).map((ch) => (typeof r !== 'undefined' && ch === s[r] ? 'hit' : ''))",
  },
  { name: "l", expr: "typeof l === 'undefined' ? 0 : l" },
  { name: "pl", expr: "typeof l === 'undefined' ? -1 : l" },
  { name: "pr", expr: "typeof r === 'undefined' ? -1 : r" },
  { name: "at", expr: "typeof r === 'undefined' ? 'none' : s[r]" },
  { name: "window", expr: "typeof r === 'undefined' ? 0 : r - l + 1" },
  { name: "best", expr: "typeof best === 'undefined' ? 0 : best" },
  {
    name: "before",
    expr: "typeof ch === 'undefined' || !last.has(ch) ? 'never' : String(last.get(ch))",
  },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  open: "A window with two edges. Grow it at the right, and when a character repeats inside it, jump the left edge past the repeat.",
  shrink:
    "'{at}' was last seen at {before}, which is still inside the window, so the left edge jumps past it to {l}.",
  grow: "Window is {window} long and best is {best}. '{at}' is at {pr}.",
  done: "The longest window was {best} characters.",
};
