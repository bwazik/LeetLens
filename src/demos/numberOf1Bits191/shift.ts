/**
 * 191, approach two: read the last bit and shift, one beat per bit position.
 *
 * This is the way most people write it first, and it is why the other one is worth
 * knowing: it takes a beat for every bit position, including the zeros, while
 * clearing the lowest bit takes a beat only for the 1s.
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
  let bit = 0;
  // @step open
  while (n !== 0) {
    bit = n & 1;
    count = count + bit;
    n = n >>> 1;
    // @step shift
  }
  // @step done
  return count;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "hammingWeight";

export const WATCH: WatchEntry[] = [
  { name: "bits", expr: "bitsOf(n, width)" },
  { name: "tones", expr: "tonesOf(n, width)" },
  { name: "bitAt", expr: "lastCell(n)" },
  { name: "nValue", expr: "n" },
  { name: "count", expr: "count" },
  { name: "bit", expr: "bit" },
  { name: "left", expr: "countBits(n)" },
];

export const NOTES: Record<string, string> = {
  open: "n = {nValue}, which is {left} set bits. Each beat reads the last bit and shifts the whole number right, so this takes one beat per bit position, zeros included.",
  shift:
    "The last bit was {bit}, so count is {count}. After the shift n is {nValue} and the row has moved one cell right.",
  done: "n has run out of bits, so the answer is {count}.",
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
  "    var bit = 0; // @js:3",
  "    while (n != 0) { // @js:4",
  "        bit = n & 1; // @js:5",
  "        count = count + bit; // @js:6",
  "        n = n >> 1; // @js:7",
  "    } // @js:8",
  "    return count; // @js:9",
  "} // @js:10",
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
  id: "shift",
  label: "read and shift",
  summary:
    "Add the last bit, then shift the number right, once per bit position: O(32) whatever the number holds.",
  build: (values) => buildPlan(values.n ?? ""),
  setup: (values) => {
    const n = parseN(values.n ?? "");
    return { args: [n], context: contextFor(n), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
