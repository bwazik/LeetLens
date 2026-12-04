/**
 * 155, the one approach: a second stack that carries the minimum.
 *
 * Every push writes to both stacks, so the top of the second one is always the
 * smallest value in the first. That is the whole design: min() is a read, not a
 * search, and popping one value pops its minimum with it.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function runMinStack(ops) {
  const items = [];
  const mins = [];
  const answers = [];
  // @step open
  for (let k = 0; k < ops.length; k = k + 1) {
    const op = ops[k];
    if (op.startsWith("push")) {
      const x = Number(op.split(" ")[1]);
      items.push(x);
      mins.push(mins.length === 0 ? x : Math.min(x, mins[mins.length - 1]));
      // @step push if k < ops.length - 1
    } else if (op === "pop") {
      items.pop();
      mins.pop();
      // @step pop if k < ops.length - 1
    } else if (op === "top") {
      answers.push(items[items.length - 1]);
      // @step top if k < ops.length - 1
    } else {
      answers.push(mins[mins.length - 1]);
      // @step min if k < ops.length - 1
    }
    // @step done if k === ops.length - 1
  }
  return answers;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "runMinStack";

export const WATCH: WatchEntry[] = [
  "items",
  "mins",
  "op",
  "answers",
  { name: "pushed", expr: "typeof x === 'undefined' ? 'none' : x" },
  { name: "min", expr: "mins.length === 0 ? 'none' : mins[mins.length - 1]" },
  { name: "onTop", expr: "items.length === 0 ? 'none' : items[items.length - 1]" },

  { name: "depth", expr: "items.length" },
];

export const NOTES: Record<string, string> = {
  open: "Two stacks start empty: the values, and the smallest value in the stack so far. Every call below keeps them in step.",
  push: "{pushed} goes on both stacks, and the minimum stack gets {min} - the smaller of {pushed} and what was under it, so nothing has to be searched later.",
  pop: "The top comes off both stacks, so min() is {min} again straight away - nothing is searched.",
  top: "top() reads the value on the end of the first stack: {onTop}, with nothing removed.",
  min: "min() reads the top of the second stack: {min}, in one step, with {depth|value} on the stack.",
  done: "The values the reads returned, in the order they were asked for: {answers}.",
};
