/**
 * 394, approach two: count first, then build.
 *
 * No stack anywhere. Pass one walks the string from the right and works out how
 * many characters each block is worth, which gives the exact size of the answer.
 * Pass two walks left to right and fills a buffer of exactly that size, copying a
 * finished block over itself as often as its repeat count says.
 */
import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan, type ViewSpec } from "../../lib/plan";
import type { ApproachSpec } from "../../lib/demo";
import { INPUT, MAX_STEPS, parseInput } from "./input";

export const SOURCE = `function decodeString(s) {
  const acc = [];
  const buffer = [];
  const outStart = [];
  const multAt = [];
  let total = 0;
  let depth = 0;
  let write = 0;
  let from = 0;
  let count = 0;
  let copies = 0;
  let size = 0;
  let i = s.length - 1;
  // @step count-start
  while (i >= 0) {
    const c = s[i];
    if (c === "]") {
      depth = depth + 1;
      acc[depth] = 0;
      i = i - 1;
    } else if (c === "[") {
      let num = 0;
      let place = 1;
      let k = i - 1;
      while (k >= 0 && s[k] >= "0" && s[k] <= "9") {
        num = num + Number(s[k]) * place;
        place = place * 10;
        k = k - 1;
      }
      const blockSize = acc[depth];
      acc[depth] = 0;
      acc[depth - 1] = (acc[depth - 1] || 0) + num * blockSize;
      depth = depth - 1;
      // @step count-group
      i = k;
    } else {
      acc[depth] = (acc[depth] || 0) + 1;
      i = i - 1;
    }
  }
  total = acc[0] || 0;
  // @step count-total
  while (buffer.length < total) buffer.push("");
  i = 0;
  depth = 0;
  // @step build-start
  while (i < s.length) {
    const ch = s[i];
    if (ch === "]") {
      depth = depth - 1;
      from = outStart[depth];
      copies = multAt[depth];
      count = multAt[depth] - 1;
      size = write - from;
      let k = 0;
      while (k < count * size) {
        buffer[write + k] = buffer[from + k];
        k = k + 1;
      }
      write = write + count * size;
      // @step build-repeat
      i = i + 1;
    } else if (ch === "[") {
      i = i + 1;
    } else if (ch >= "0" && ch <= "9") {
      let num = 0;
      while (i < s.length && s[i] >= "0" && s[i] <= "9") {
        num = num * 10 + Number(s[i]);
        i = i + 1;
      }
      outStart[depth] = write;
      multAt[depth] = num;
      depth = depth + 1;
      // @step build-open
    } else {
      buffer[write] = ch;
      write = write + 1;
      // @step build-letter
      i = i + 1;
    }
  }
  // @step done
  return buffer.join("");
}`;

/** Function declared in SOURCE. */
export const ENTRY = "decodeString";

/** Captured at every beat. `num` and `blockSize` are only in scope inside the
 *  counting branch, so they record as undefined at the other beats. */
export const WATCH: WatchEntry[] = [
  "chars",
  "tones",
  "buffer",
  "i",
  "total",
  "depth",
  "write",
  "from",
  "count",
  "copies",
  "size",
  "num",
  "blockSize",
  { name: "ch", expr: "s[i]" },
  { name: "cell", expr: "write - 1" },
  { name: "result", expr: "buffer.join('')" },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  "count-start": 'First pass, from the right: i = {i}, so start at "{ch}".',
  "count-group": "This block repeats {num|time} over {blockSize|character}.",
  "count-total": "The answer needs exactly {total|character}, so the buffer can be that size.",
  "build-start": "Second pass, left to right: an empty buffer of {total|cell}, and write = 0.",
  "build-open": "A group of {num}: its copies start at cell {write}.",
  "build-letter": 'The letter "{ch}" goes into cell {cell}, so write moves to {write}.',
  "build-repeat":
    "×{copies}: after the first copy, {count} more of the same {size}-cell block, so write moves to {write}.",
  done: 'Done: "{result}".',
};

export const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "input",
    label: "s",
    source: "chars",
    tonesSource: "tones",
    pointers: [{ name: "i", indexSource: "i" }],
  },
  {
    kind: "array",
    id: "buffer",
    label: "buffer",
    source: "buffer",
    pointers: [{ name: "write", indexSource: "write" }],
  },
  { kind: "scalar", id: "total", label: "total", source: "total", hint: "int", emphasis: true },
  { kind: "scalar", id: "write", label: "write", source: "write", hint: "int" },
  { kind: "scalar", id: "depth", label: "depth", source: "depth", hint: "int" },
];

const LEGEND = [
  { label: "digit", tone: "digit" },
  { label: "bracket", tone: "bracket" },
  { label: "letter", tone: "letter" },
];

/** The character row and its tones: drawing only, so they are context, not code. */
function drawing(s: string) {
  const chars = s.split("");
  const tones = chars.map((c) =>
    c >= "0" && c <= "9" ? "digit" : c === "[" || c === "]" ? "bracket" : "letter",
  );
  return { chars, tones };
}

export function buildPlan(s: string = INPUT): Plan {
  const { trace } = runProgram({
    title: "394. Decode String",
    input: s,
    source: SOURCE,
    entry: ENTRY,
    args: [s],
    watch: WATCH,
    notes: NOTES,
    context: drawing(s),
  });

  if (trace.steps.length > MAX_STEPS) {
    throw new Error(
      "That input needs more than " + String(MAX_STEPS) + " steps. Try something shorter.",
    );
  }

  return toPlan(trace, {
    id: "decode-string-394",
    views: VIEWS,
    layout: {
      canvas: "input",
      panels: [
        { id: "scalars", views: ["total", "write", "depth"] },
        { id: "buffer", views: ["buffer"] },
      ],
    },
    legend: LEGEND,
  });
}

export const approach: ApproachSpec = {
  // A beat per letter cell, so a 5-letter input runs past the 16-beat default.
  beats: 20,
  id: "count-build",
  label: "count then build",
  summary:
    "Counts the answer's size from the right, then fills a buffer of that size from the left: no stack, O(n) time.",
  build: (values) => buildPlan(parseInput(values.s ?? "")),
  setup: (values) => ({ args: [parseInput(values.s ?? "")] }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};
