/**
 * 150, approach one: push each number, and when an operator comes up pop two and
 * push the result back. The stack is the canvas, and the token row sits beside it
 * so the reader can see which token is being read.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec } from "../../lib/demo";
import { VIEWS, LAYOUT } from "./views";
import { parseTokens, INPUT_TOKENS } from "./input";
import { formatText as format } from "../../lib/format";

export const SOURCE = `function evalRPN(tokens) {
  const stack = [];
  // @step setup
  let next = 0;
  while (next < tokens.length) {
    const token = tokens[next];
    if (token === "+" || token === "-" || token === "*" || token === "/") {
      const right = stack.pop();
      const left = stack.pop();
      const value = token === "+" ? left + right : token === "-" ? left - right : token === "*" ? left * right : Math.trunc(left / right);
      stack.push(value);
      // @step apply
    } else {
      stack.push(Number(token));
      // @step push
    }
    next += 1;
  }
  // @step done
  return stack.pop();
}`;

/** Function declared in SOURCE. */
export const ENTRY = "evalRPN";

export const WATCH: WatchEntry[] = [
  { name: "stackItems", expr: "stack.map(String)" },
  { name: "tokenCells", expr: "tokens" },
  { name: "tokenTones", expr: "tonesOf(tokens, next)" },
  { name: "nextIndex", expr: "next" },
  { name: "depth", expr: "stack.length" },
];

export const NOTES: Record<string, string> = {
  setup:
    "An empty stack. Numbers go on it; an operator takes the two on top off and puts its result back.",
  apply:
    "An operator: the two top values come off, the result goes back on. The stack now holds {depth} value(s).",
  push: "A number goes on the stack. The stack now holds {depth} value(s).",
  done: "Every token is read, and the stack holds {depth} value, which is the answer.",
};

/** The same algorithm in C#, mirroring the JavaScript line for line. */
const CSHARP = [
  "static int EvalRpn(List<string> tokens) { // @js:1",
  "    var stack = new Stack<int>(); // @js:2",
  "    // beat: setup // @js:3",
  "    var next = 0; // @js:4",
  "    while (next < tokens.Count) { // @js:5",
  "        var token = tokens[next]; // @js:6",
  '        if (token == "+" || token == "-" || token == "*" || token == "/") { // @js:7',
  "            var right = stack.Pop(); // @js:8",
  "            var left = stack.Pop(); // @js:9",
  '            var value = token == "+" ? left + right : token == "-" ? left - right : token == "*" ? left * right : left / right; // @js:10',
  "            stack.Push(value); // @js:11",
  "            // beat: apply // @js:12",
  "        } else { // @js:13",
  "            stack.Push(int.Parse(token)); // @js:14",
  "            // beat: push // @js:15",
  "        } // @js:16",
  "        next += 1; // @js:17",
  "    } // @js:18",
  "    // beat: done // @js:19",
  "    return stack.Pop(); // @js:20",
  "} // @js:21",
];

/** The one helper a watch expression needs: tones for the token row. */
export function contextFor() {
  return {
    tonesOf: (list: string[], at: number): string[] =>
      list.map((_unused, cell) => (cell === at ? "now" : cell < at ? "out" : "")),
  };
}

/** Strips JSON-style brackets, quotes and backslashes so the typed list reads as plain comma text. */
function plainTokens(raw: string): string {
  return raw.replace(/[[\]"\\]/g, "");
}

export function buildPlan(tokensText: string = INPUT_TOKENS): Plan {
  const tokens = parseTokens(plainTokens(tokensText));

  const { trace } = runProgram({
    title: "150. Evaluate Reverse Polish Notation",
    input: tokens.join(", "),
    source: SOURCE,
    entry: ENTRY,
    args: [tokens],
    watch: WATCH,
    notes: NOTES,
    context: contextFor(),
    format,
  });

  return toPlan(trace, {
    id: "evaluate-reverse-polish-notation-150",
    views: VIEWS,
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "stack-scan",
  label: "stack scan",
  summary:
    "Push each number; on an operator, pop two and push the result. One pass over the tokens: O(n) time and O(n) stack space.",
  build: (values) => buildPlan(values.tokens ?? ""),
  setup: (values) => {
    const tokens = parseTokens(plainTokens(values.tokens ?? ""));
    return { args: [tokens], context: contextFor(), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};
