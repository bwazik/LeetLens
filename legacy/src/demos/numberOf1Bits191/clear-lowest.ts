/**
 * 191, approach one: take the lowest set bit off, one beat per set bit.
 *
 * `n & (n - 1)` drops the lowest 1 and leaves everything above it alone, so the
 * walk is as long as the number of 1s, not the number of bits. The row of bits is
 * the canvas and the count is the answer.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { contextFor } from "./bits";
import { VIEWS, LAYOUT } from "./views";
import { parseN, INPUT_N } from "./input";
import { formatText as format } from "../../lib/format";

export const SOURCE = `function hammingWeight(n) {
  let count = 0;
  // @step open
  while (n !== 0) {
    count = count + 1;
    n = n & (n - 1);
    // @step clear
  }
  // @step done
  return count;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "hammingWeight";

export const WATCH: WatchEntry[] = [
  { name: "bits", expr: "bitsOf(n, width)" },
  { name: "tones", expr: "tonesOf(n, width)" },
  { name: "bitAt", expr: "lowestCell(n)" },
  { name: "nValue", expr: "n" },
  { name: "count", expr: "count" },
  { name: "left", expr: "countBits(n)" },
];

export const NOTES: Record<string, string> = {
  open: "n = {nValue}, which is {left} set bits. Each beat takes the lowest 1 off, so the walk is as long as the number of 1s, not the number of bits.",
  clear: "The lowest 1 comes off: n is {nValue} now and count is {count}. Set bits left: {left}.",
  done: "n is 0, so there is nothing left to take off. The answer is {count}.",
};

/**
 * The structures this walk keeps: the row of bits, the number itself and the
 * count. Every one of them is on screen.
 */
export const STATE: StateEntry[] = [
  { name: "bits", kind: "row", view: "bits" },
  { name: "nValue", kind: "scalar", view: "n" },
  { name: "count", kind: "scalar", view: "count" },
];

/** The same algorithm in C#, mirroring the JavaScript line for line. */
const CSHARP = [
  "static int HammingWeight(int n) { // @js:1",
  "    var count = 0; // @js:2",
  "    while (n != 0) { // @js:3",
  "        count = count + 1; // @js:4",
  "        n = n & (n - 1); // @js:5",
  "    } // @js:6",
  "    return count; // @js:7",
  "} // @js:8",
];

export function buildPlan(nText: string = INPUT_N): Plan {
  const n = parseN(nText);
  const context = contextFor(n);

  const { trace } = runProgram({
    title: "191. Number of 1 Bits",
    input: String(n),
    source: SOURCE,
    entry: ENTRY,
    args: [n],
    watch: WATCH,
    notes: NOTES,
    context,
    format,
  });

  return toPlan(trace, {
    id: "number-of-1-bits-191",
    views: VIEWS,
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "clear-lowest",
  label: "clear the lowest bit",
  summary:
    "n & (n - 1) drops the lowest set bit and touches nothing above it, so the loop runs once per 1: O(number of set bits).",
  build: (values) => buildPlan(values.n ?? ""),
  setup: (values) => {
    const n = parseN(values.n ?? "");
    return { args: [n], context: contextFor(n), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
