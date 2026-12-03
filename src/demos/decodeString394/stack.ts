/**
 * 394, approach one: two stacks.
 *
 * `SOURCE` is one string: it is the code that runs and the code the panel shows.
 * The `// @step <name>` lines are the beats - they are compiled into capture
 * calls at the same spot and removed from the displayed text, so a beat's line
 * number comes from the text itself. `WATCH` says which variables each beat
 * captures. Every C# line carries `// @js:<n>` pointing at the line of `SOURCE`
 * it mirrors.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan, type ViewSpec } from "../../lib/plan";
import type { ApproachSpec } from "../../lib/demo";

export const SOURCE = `function decodeString(s) {
  const counts = [];
  const pieces = [];
  let number = 0;
  let text = "";
  let i = 0;
  // @step init
  while (i < s.length) {
    const ch = s[i];
    if (ch >= "0" && ch <= "9") {
      number = number * 10 + Number(ch);
      // @step digit
    } else if (ch === "[") {
      counts.push(number);
      pieces.push(text);
      number = 0;
      text = "";
      // @step open
    } else if (ch === "]") {
      const repeat = counts.pop();
      const before = pieces.pop();
      const piece = text;
      let added = "";
      let k = 0;
      while (k < repeat) {
        added = added + text;
        k = k + 1;
      }
      text = before + added;
      // @step close
    } else {
      text = text + ch;
      if (i + 1 < s.length && s[i + 1] >= "a" && s[i + 1] <= "z") {
        i = i + 1;
        continue;
      }
      // @step letters
    }
    i = i + 1;
  }
  // @step done
  return text;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "decodeString";

/** Captured at every beat. A name that is not in scope yet records as undefined. */
export const WATCH = [
  "chars",
  "tones",
  "counts",
  "pieces",
  "number",
  "text",
  "i",
  "ch",
  // The values that just went on the stacks, for the open beat's sentence: they
  // are read back off the stacks rather than kept in variables of their own.
  { name: "pushedNumber", expr: "counts.length > 0 ? counts[counts.length - 1] : 0" },
  { name: "pushedText", expr: "pieces.length > 0 ? pieces[pieces.length - 1] : ''" },
  "repeat",
  "before",
  "piece",
];

/** One sentence per beat; `{name}` is filled from the captured variables. */
export const NOTES: Record<string, string> = {
  init: "Empty stacks, number = {number}, text = {text}.",
  digit: 'Digit "{ch}": number = {number}.',
  open: 'Open "{ch}": push {pushedNumber} and "{pushedText}", then start empty.',
  close: 'Close "{ch}": repeat {repeat} of "{piece}", so text = "{text}".',
  letters: 'Read the letters: text = "{text}".',
  done: 'Done: "{text}".',
};

import { INPUT, MAX_STEPS, parseInput } from "./input";

const VIEWS: ViewSpec[] = [
  {
    kind: "array",
    id: "input",
    label: "s",
    source: "chars",
    tonesSource: "tones",
    pointers: [{ name: "i", indexSource: "i" }],
  },
  { kind: "scalar", id: "number", label: "number", source: "number", hint: "int", emphasis: true },
  { kind: "scalar", id: "text", label: "text", source: "text", hint: "string" },
  {
    kind: "stack",
    id: "counts",
    label: "counts",
    source: "counts",
    hint: "numbers",
  },
  {
    kind: "stack",
    id: "pieces",
    label: "pieces",
    source: "pieces",
    hint: "strings",
  },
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
        { id: "stacks", views: ["counts", "pieces"] },
        { id: "current", views: ["number", "text"] },
      ],
    },
    legend: LEGEND,
  });
}

export const approach: ApproachSpec = {
  id: "stack",
  label: "two stacks",
  summary:
    "One stack holds the repeat counts, one the text so far: O(n) time, and the nesting depth in space.",
  build: (values) => buildPlan(parseInput(values.s ?? "")),
  setup: (values) => ({ args: [parseInput(values.s ?? "")] }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};
