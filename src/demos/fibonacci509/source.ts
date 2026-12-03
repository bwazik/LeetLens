/**
 * 509, the one approach: the textbook recursion, with a memo.
 *
 * The beats are the two halves of a recursive call, because those are the two
 * halves people lose track of: `enter` is a frame going on, and `return` is that
 * frame coming off with a number for whoever called it. A call the memo answers
 * is one beat, because nothing goes on and comes back off again.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function fib(n) {
  const memo = new Map();
  let calls = 0;
  // @step open
  function go(k) {
    calls = calls + 1;
    if (memo.has(k)) {
      // @step hit
      return memo.get(k);
    }
    // @step enter
    let value = k;
    if (k >= 2) {
      value = go(k - 1) + go(k - 2);
    }
    memo.set(k, value);
    // @step return
    return value;
  }
  const result = go(n);
  // @step done
  return result;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "fib";

/** The call in play at this beat; -1 once the walk is over. */
const AT = "typeof k === 'undefined' ? -1 : k";

export const WATCH: WatchEntry[] = [
  "n",
  "calls",
  { name: "memo", expr: "memo" },
  { name: "frames", expr: "stackAt(calls, " + AT + ", beat)" },
  { name: "depth", expr: "stackAt(calls, " + AT + ", beat).length" },
  { name: "returnsTo", expr: "callerOf(calls, " + AT + ", beat)" },
  { name: "needs", expr: "needsOf(calls, " + AT + ", beat)" },
  { name: "at", expr: "typeof k === 'undefined' ? 'none' : 'fib(' + k + ')'" },
  { name: "value", expr: "typeof k === 'undefined' || !memo.has(k) ? 0 : memo.get(k)" },
  { name: "answer", expr: "memo.has(n) ? memo.get(n) : 'so far'" },
  { name: "nodes", expr: "nodes" },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  open:
    "fib({n}). Every call goes on the stack and comes off with a number; a call the memo already answered never goes on, and its subtree stays faint. The stack starts empty.",
  enter:
    "{at} goes on the stack: {depth|frame} live, and when it comes off it goes back to {returnsTo}.",
  hit: "The memo already has {at} = {value}, so no frame goes on: the answer lands straight in {returnsTo}, which still needs {needs}.",
  return:
    "{at} comes off the stack with {value} and lands in {returnsTo}, which was waiting for it. {returnsTo} still needs {needs}.",
  done:
    "The stack is empty again: fib({n}) = {answer}, in {calls|call}; worked out without the memo it would take {nodes}.",
};
