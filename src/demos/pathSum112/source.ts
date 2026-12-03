/**
 * 112, the one approach: carry what is still needed down, hand a boolean back up.
 *
 * The beats are the two halves of a call, because those are what people lose track
 * of: `enter` is a frame going on with a number still to find, and `return` is that
 * frame coming off with an answer for the frame below. A leaf answers the question
 * outright, so it has its own beat.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function hasPathSum(root, targetSum) {
  let calls = 0;
  // @step open
  function go(node, remaining) {
    calls = calls + 1;
    const me = calls;
    // @step enter
    const left = remaining - node.value;
    if (node.left === null && node.right === null) {
      // @step leaf
      return left === 0;
    }
    let found = false;
    if (node.left !== null && go(node.left, left)) found = true;
    if (!found && node.right !== null && go(node.right, left)) found = true;
    // @step return
    return found;
  }
  const result = root === null ? false : go(root, targetSum);
  // @step done
  return result;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "hasPathSum";

/** The frame this beat stands in: the call's own number, not the running count. */
const FRAME = "typeof me === 'undefined' ? 0 : me";

export const WATCH: WatchEntry[] = [
  { name: "target", expr: "targetSum" },
  { name: "calls", expr: "calls" },
  { name: "frames", expr: "stackAt(" + FRAME + ", beat)" },
  { name: "depth", expr: "stackAt(" + FRAME + ", beat).length" },
  { name: "returnsTo", expr: "callerOf(" + FRAME + ", beat)" },
  { name: "needs", expr: "needsOf(" + FRAME + ", beat)" },
  { name: "at", expr: "labelAt(" + FRAME + ", beat)" },
  { name: "remaining", expr: "remainingAt(" + FRAME + ", beat)" },
  { name: "left", expr: "afterAt(" + FRAME + ", beat)" },
  { name: "value", expr: "valueAt(" + FRAME + ", beat)" },
  { name: "path", expr: "pathAt(" + FRAME + ", beat)" },
  {
    name: "answer",
    expr:
      "(beat === 'done' || (beat === 'return' && (" +
      FRAME +
      ") === 1)) ? String(answer) : 'so far'",
  },
  { name: "cells", expr: "cells" },
  { name: "values", expr: "values" },
  { name: "childLeft", expr: "childLeft" },
  { name: "childRight", expr: "childRight" },
  { name: "rootIndex", expr: "rootIndex" },
  { name: "statuses", expr: "statusAt(" + FRAME + ", beat, calls)" },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  open: "hasPathSum looks for {target} over a tree of {cells|cell}. Each call carries what is still needed, and a leaf answers with whether its remainder is 0. The stack starts empty.",
  enter:
    "{at} goes on the stack with {remaining} still needed, and the path so far is {path}. When it comes off it goes back to {returnsTo}, and {needs}.",
  leaf: "{at} is a leaf: its own value takes the remainder to {left}, and only 0 would be a path, so it hands {value} back to {returnsTo}. {needs}.",
  return: "{at} comes off the stack with {value} and lands in {returnsTo}; {needs}.",
  done: "The stack is empty again: the answer is {answer}, in {calls|call}.",
};
