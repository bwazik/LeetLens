/**
 * 150, approach two: reuse the token row as the stack. A write pointer marks where
 * the next value lands, so an operator takes its two operands from the cells just
 * behind the pointer and writes its result back into the lower one. No extra list
 * is needed. The token row is the canvas.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec } from "../../lib/demo";
import { CELLS_VIEWS, CELLS_LAYOUT } from "./views";
import { parseTokens, INPUT_TOKENS } from "./input";
import { formatText as format } from "../../lib/format";

export const SOURCE = `function evalRPN(tokens) {
  let write = 0;
  // @step setup
  let read = 0;
  while (read < tokens.length) {
    const token = tokens[read];
    if (token === "+" || token === "-" || token === "*" || token === "/") {
      write -= 1;
      const right = Number(tokens[write]);
      write -= 1;
      const left = Number(tokens[write]);
      const value = token === "+" ? left + right : token === "-" ? left - right : token === "*" ? left * right : Math.trunc(left / right);
      tokens[write] = String(value);
      write += 1;
      // @step apply
    } else {
      tokens[write] = token;
      write += 1;
      // @step push
    }
    read += 1;
  }
  // @step done
  return Number(tokens[0]);
}`;

/** Function declared in SOURCE. */
export const ENTRY = "evalRPN";

export const WATCH: WatchEntry[] = [
  { name: "cells", expr: "tokens.map(String)" },
  { name: "cellTones", expr: "tonesOf(tokens, write, read)" },
  { name: "writeAt", expr: "write" },
  { name: "readAt", expr: "read" },
  { name: "depth", expr: "write" },
  { name: "resultValue", expr: 'write > 0 ? String(tokens[write - 1]) : "none"' },
];

export const NOTES: Record<string, string> = {
  setup:
    "No stack of its own: the token row is reused. The write pointer starts at the front, and the next token is read at {readAt}.",
  apply:
    "An operator takes the two values just behind the write pointer and writes its result back at the lower cell. Depth is {depth}.",
  push: "A number is copied to the write pointer, which moves right. Depth is {depth}.",
  done: "Every token is read, and the answer sits in the first cell: {resultValue}.",
};

/** The same algorithm in C#, mirroring the JavaScript line for line. */
const CSHARP = [
  "static int EvalRpn(List<string> tokens) { // @js:1",
  "    var write = 0; // @js:2",
  "    // beat: setup // @js:3",
  "    var read = 0; // @js:4",
  "    while (read < tokens.Count) { // @js:5",
  "        var token = tokens[read]; // @js:6",
  '        if (token == "+" || token == "-" || token == "*" || token == "/") { // @js:7',
  "            write -= 1; // @js:8",
  "            var right = int.Parse(tokens[write]); // @js:9",
  "            write -= 1; // @js:10",
  "            var left = int.Parse(tokens[write]); // @js:11",
  '            var value = token == "+" ? left + right : token == "-" ? left - right : token == "*" ? left * right : left / right; // @js:12',
  "            tokens[write] = value.ToString(); // @js:13",
  "            write += 1; // @js:14",
  "            // beat: apply // @js:15",
  "        } else { // @js:16",
  "            tokens[write] = token; // @js:17",
  "            write += 1; // @js:18",
  "            // beat: push // @js:19",
  "        } // @js:20",
  "        read += 1; // @js:21",
  "    } // @js:22",
  "    // beat: done // @js:23",
  "    return int.Parse(tokens[0]); // @js:24",
  "} // @js:25",
];

/** The one helper a watch expression needs: tones for the reused token row. */
export function contextFor() {
  return {
    tonesOf: (list: string[], write: number, read: number): string[] =>
      list.map((_unused, cell) => (cell === read ? "now" : cell < write ? "out" : "")),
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
    views: CELLS_VIEWS,
    layout: CELLS_LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "in-place-cells",
  label: "in place, tokens as the stack",
  summary:
    "A write pointer reuses the token row as the stack: operators overwrite the cell behind them. One pass over the tokens: O(n) time and O(1) extra space.",
  build: (values) => buildPlan(values.tokens ?? ""),
  setup: (values) => {
    const tokens = parseTokens(plainTokens(values.tokens ?? ""));
    return { args: [tokens], context: contextFor(), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};
