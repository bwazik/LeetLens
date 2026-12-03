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
  const chars = s.split("");
  const tones = chars.map((c) =>
    c >= "0" && c <= "9" ? "digit" : c === "[" || c === "]" ? "bracket" : "letter",
  );
  const acc = [];
  const buffer = [];
  const outStart = [];
  const multAt = [];
  let total = 0;
  let depth = 0;
  let write = 0;
  let from = 0;
  let count = 0;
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
      const blockLen = acc[depth];
      acc[depth] = 0;
      acc[depth - 1] = (acc[depth - 1] || 0) + num * blockLen;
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
      i = i + 1;
    }
  }
  // @step done
  return buffer.join("");
}`;

/** Function declared in SOURCE. */
export const ENTRY = "decodeString";

/** Captured at every beat. `num` and `blockLen` are only in scope inside the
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
  "size",
  "num",
  "blockLen",
  { name: "ch", expr: "s[i]" },
  { name: "result", expr: "buffer.join('')" },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  "count-start": 'First pass, from the right: i = {i}, so start at "{ch}".',
  "count-group": "This block repeats {num} times over {blockLen} characters.",
  "count-total": "The answer needs exactly {total} characters, so the buffer can be that size.",
  "build-start": "Second pass, left to right: an empty buffer of {total} cells, and write = 0.",
  "build-open": "A group of {num}: its copies start at cell {write}.",
  "build-repeat": "Repeat ×{count}: {size} cells copied, so write moves to {write}.",
  done: 'Done: "{result}".',
};

const CSHARP = [
  "static string DecodeString(string s) { // @js:1",
  "    var chars = s.ToCharArray(); // @js:2",
  "    var tones = chars.Select(ToneOf).ToArray(); // @js:3",
  "    var acc = new int[s.Length + 2]; // @js:6",
  "    var buffer = new char[0]; // @js:7",
  "    var outStart = new int[s.Length + 2]; // @js:8",
  "    var multAt = new int[s.Length + 2]; // @js:9",
  "    var total = 0; // @js:10",
  "    var depth = 0; // @js:11",
  "    var write = 0; // @js:12",
  "    var from = 0; // @js:13",
  "    var count = 0; // @js:14",
  "    var size = 0; // @js:15",
  "    var i = s.Length - 1; // @js:16",
  "    while (i >= 0) { // @js:17",
  "        var c = s[i]; // @js:18",
  "        if (c == ']') { // @js:19",
  "            depth = depth + 1; // @js:20",
  "            acc[depth] = 0; // @js:21",
  "            i = i - 1; // @js:22",
  "        } else if (c == '[') { // @js:23",
  "            var num = 0; // @js:24",
  "            var place = 1; // @js:25",
  "            var k = i - 1; // @js:26",
  "            while (k >= 0 && s[k] >= '0' && s[k] <= '9') { // @js:27",
  "                num = num + (s[k] - '0') * place; // @js:28",
  "                place = place * 10; // @js:29",
  "                k = k - 1; // @js:30",
  "            } // @js:31",
  "            var blockLen = acc[depth]; // @js:32",
  "            acc[depth] = 0; // @js:33",
  "            acc[depth - 1] = acc[depth - 1] + num * blockLen; // @js:34",
  "            depth = depth - 1; // @js:35",
  "            i = k; // @js:36",
  "        } else { // @js:37",
  "            acc[depth] = acc[depth] + 1; // @js:38",
  "            i = i - 1; // @js:39",
  "        } // @js:40",
  "    } // @js:41",
  "    total = acc[0]; // @js:42",
  "    Array.Resize(ref buffer, total); // @js:43",
  "    i = 0; // @js:44",
  "    depth = 0; // @js:45",
  "    while (i < s.Length) { // @js:46",
  "        var ch = s[i]; // @js:47",
  "        if (ch == ']') { // @js:48",
  "            depth = depth - 1; // @js:49",
  "            from = outStart[depth]; // @js:50",
  "            count = multAt[depth] - 1; // @js:51",
  "            size = write - from; // @js:52",
  "            var k = 0; // @js:53",
  "            while (k < count * size) { // @js:54",
  "                buffer[write + k] = buffer[from + k]; // @js:55",
  "                k = k + 1; // @js:56",
  "            } // @js:57",
  "            write = write + count * size; // @js:58",
  "            i = i + 1; // @js:59",
  "        } else if (ch == '[') { // @js:60",
  "            i = i + 1; // @js:61",
  "        } else if (ch >= '0' && ch <= '9') { // @js:62",
  "            var num = 0; // @js:63",
  "            while (i < s.Length && s[i] >= '0' && s[i] <= '9') { // @js:64",
  "                num = num * 10 + (s[i] - '0'); // @js:65",
  "                i = i + 1; // @js:66",
  "            } // @js:67",
  "            outStart[depth] = write; // @js:68",
  "            multAt[depth] = num; // @js:69",
  "            depth = depth + 1; // @js:70",
  "        } else { // @js:71",
  "            buffer[write] = ch; // @js:72",
  "            write = write + 1; // @js:73",
  "            i = i + 1; // @js:74",
  "        } // @js:75",
  "    } // @js:76",
  "    return new string(buffer); // @js:77",
  "} // @js:78",
];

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

export function buildPlan(s: string = INPUT): Plan {
  const { trace } = runProgram({
    title: "394. Decode String",
    input: s,
    source: SOURCE,
    entry: ENTRY,
    args: [s],
    watch: WATCH,
    notes: NOTES,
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
    display: { language: "C#", code: CSHARP, declaration: "const CSHARP = [" },
  });
}

export const approach: ApproachSpec = {
  id: "count-build",
  label: "count then build",
  summary:
    "Counts the answer's size from the right, then fills a buffer of that size from the left: no stack, O(n) time.",
  build: (values) => buildPlan(parseInput(values.s ?? "")),
  setup: (values) => ({ args: [parseInput(values.s ?? "")] }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};
