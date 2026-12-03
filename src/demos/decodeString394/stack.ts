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
  // Only for the drawing: one tone per character.
  const chars = s.split("");
  const tones = chars.map((c) =>
    c >= "0" && c <= "9" ? "digit" : c === "[" || c === "]" ? "bracket" : "letter",
  );
  const countStack = [];
  const strStack = [];
  let curNum = 0;
  let curStr = "";
  let i = 0;
  // @step init
  while (i < s.length) {
    const ch = s[i];
    if (ch >= "0" && ch <= "9") {
      curNum = curNum * 10 + Number(ch);
      // @step digit
    } else if (ch === "[") {
      const pushedNum = curNum;
      const pushedStr = curStr;
      countStack.push(curNum);
      strStack.push(curStr);
      curNum = 0;
      curStr = "";
      // @step open
    } else if (ch === "]") {
      const repeat = countStack.pop();
      const prev = strStack.pop();
      const piece = curStr;
      let added = "";
      let k = 0;
      while (k < repeat) {
        added = added + curStr;
        k = k + 1;
      }
      curStr = prev + added;
      // @step close
    } else {
      curStr = curStr + ch;
      if (i + 1 < s.length && s[i + 1] >= "a" && s[i + 1] <= "z") {
        i = i + 1;
        continue;
      }
      // @step letters
    }
    i = i + 1;
  }
  // @step done
  return curStr;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "decodeString";

/** Captured at every beat. A name that is not in scope yet records as undefined. */
export const WATCH = [
  "chars",
  "tones",
  "countStack",
  "strStack",
  "curNum",
  "curStr",
  "i",
  "ch",
  "pushedNum",
  "pushedStr",
  "repeat",
  "prev",
  "piece",
];

/** One sentence per beat; `{name}` is filled from the captured variables. */
export const NOTES: Record<string, string> = {
  init: "Empty stacks, curNum = {curNum}, curStr = {curStr}.",
  digit: 'Digit "{ch}": curNum = {curNum}.',
  open: 'Open "{ch}": push {pushedNum} and "{pushedStr}", then start empty.',
  close: 'Close "{ch}": repeat {repeat} of "{piece}", so curStr = "{curStr}".',
  letters: 'Read the letters: curStr = "{curStr}".',
  done: 'Done: "{curStr}".',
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
  { kind: "scalar", id: "curNum", label: "curNum", source: "curNum", hint: "int", emphasis: true },
  { kind: "scalar", id: "curStr", label: "curStr", source: "curStr", hint: "string" },
  {
    kind: "stack",
    id: "countStack",
    label: "intStack",
    source: "countStack",
    hint: "numbers",
  },
  {
    kind: "stack",
    id: "strStack",
    label: "strStack",
    source: "strStack",
    hint: "strings",
  },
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
        { id: "stacks", views: ["countStack", "strStack"] },
        { id: "current", views: ["curNum", "curStr"] },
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
