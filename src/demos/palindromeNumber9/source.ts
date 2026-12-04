/**
 * 9, the one approach: reverse the second half and compare.
 *
 * The beats are one digit coming off the tail, because that is the arithmetic the
 * problem is about: `x % 10` takes the digit, `Math.floor(x / 10)` drops it, and
 * `rev * 10 + digit` puts it on the front of the reversed number. The loop stops
 * as soon as rev has caught up, so only half the digits are ever reversed - which
 * is also why it cannot overflow the way reversing the whole number can.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function isPalindrome(x) {
  let rev = 0;
  if (x < 0 || (x % 10 === 0 && x !== 0)) {
    // @step reject
    return false;
  }
  // @step open
  while (x > rev) {
    rev = rev * 10 + (x % 10);
    x = Math.floor(x / 10);
    // @step peel
  }
  // @step compare
  return rev === x || Math.floor(rev / 10) === x;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "isPalindrome";

/** What is left of the number; the row of digits is drawn from it. */
const REST = "(typeof x === 'undefined' ? start : x)";

export const WATCH: WatchEntry[] = [
  { name: "digits", expr: "digitsAt(" + REST + ")" },
  { name: "tones", expr: "tonesAt(" + REST + ")" },
  { name: "peelAt", expr: "peelAt(" + REST + ", rev)" },
  { name: "built", expr: "builtAt(rev)" },
  { name: "rev", expr: "rev" },
  { name: "rest", expr: REST },
  { name: "left", expr: "String(" + REST + ").length" },
  {
    name: "next",
    expr:
      "String(" +
      REST +
      ").length === 0 ? 'Nothing is left to peel, so it is time to compare.' : 'The pointer sits on the digit that comes off next.'",
  },
  {
    name: "middle",
    expr:
      "String(start).length > 1 && String(start).length % 2 === 1 ? ' The middle digit is the one that gets dropped.' : ''",
  },
  {
    name: "palindrome",
    expr:
      "beat === 'compare' ? (rev === " +
      REST +
      " || Math.floor(rev / 10) === " +
      REST +
      " ? 'yes' : 'no') : ''",
  },
  {
    name: "verdict",
    expr:
      "rev === " +
      REST +
      " || Math.floor(rev / 10) === " +
      REST +
      " ? 'They read the same both ways' : 'They read differently'",
  },
];

export const NOTES: Record<string, string> = {
  open: "x = {rest}. The loop stops as soon as rev catches up with what is left of x, so only half the digits are ever reversed.",
  peel: "The last digit went onto the front of rev: rev is {rev} and {left|digit} left in x. {next}",
  compare: "{verdict}: rev is {rev} against {rest} left over.{middle}",
  reject: "A negative number, or one ending in 0, cannot read the same backwards.",
};
