import { runProgram, type WatchEntry } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, StateEntry } from "../../lib/demo";
import { VIEWS, LAYOUT } from "./views";
import { parseText, parsePattern, INPUT_TEXT, INPUT_PATTERN } from "./input";
import { formatText as format } from "../../lib/format";

export const SOURCE = `function minWindow(text, pattern) {
  let left = 0;
  let right = 0;
  let best = "";
  let need = makeNeed(pattern);
  let missing = pattern.length;
  // @js:let missing = pattern.length;
  // @step init
  while (right < text.length) {
    let charRight = text.charAt(right);
    // @js:let charRight = text.charAt(right);
    if (need.get(charRight) > 0) {
      missing = missing - 1;
      // @js:missing = missing - 1;
    }
    need.set(charRight, need.get(charRight) - 1);
    // @js:need.set(charRight, need.get(charRight) - 1);
    right = right + 1;
    // @js:right = right + 1;
    // @step grow if missing === 0
    while (missing === 0) {
      let candidate = text.slice(left, right);
      // @js:let candidate = text.slice(left, right);
      if (best === "" || candidate.length < best.length) {
        best = candidate;
        // @js:best = candidate;
      }
      let charLeft = text.charAt(left);
      // @js:let charLeft = text.charAt(left);
      need.set(charLeft, need.get(charLeft) + 1);
      // @js:need.set(charLeft, need.get(charLeft) + 1);
      if (need.get(charLeft) > 0) {
        missing = missing + 1;
        // @js:missing = missing + 1;
      }
      left = left + 1;
      // @js:left = left + 1;
      // @step shrink
    }
  }
  return best;
}`;

export const ENTRY = "minWindow";

function makeNeed(pattern: string): Map<string, number> {
  const map = new Map<string, number>();
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern.charAt(i);
    map.set(ch, (map.get(ch) ?? 0) + 1);
  }
  return map;
}

function lettersOf(text: string): string[] {
  return text.split("");
}

function needEntries(need: Map<string, number>): Array<{ key: string; value: string }> {
  const rows: Array<{ key: string; value: string }> = [];
  need.forEach((val, key) => {
    rows.push({ key, value: String(val) });
  });
  return rows;
}

export const WATCH: WatchEntry[] = [
  { name: "letters", expr: "lettersOf(text)" },
  { name: "left", expr: "left" },
  { name: "right", expr: "right" },
  { name: "need", expr: "needEntries(need)" },
  { name: "best", expr: 'best === "" ? "(none)" : best' },
  { name: "missing", expr: "missing" },
];

export const NOTES: Record<string, string> = {
  init: "Starting with left={left} and right={right}. The window is empty and we need all {missing} letters.",
  grow: "Expanded right to {right}. The window now holds every letter it needs, with missing={missing}.",
  shrink: "Window holds every letter! Best so far is '{best}'. Shrinking left to {left}...",
};

export const STATE: StateEntry[] = [
  { name: "letters", kind: "row", view: "letters" },
  { name: "need", kind: "map", view: "need" },
  { name: "best", kind: "scalar", view: "best" },
];

export function contextFor(text: string, pattern: string) {
  return {
    makeNeed,
    lettersOf,
    needEntries,
    text,
    pattern,
  };
}

export function buildPlan(
  textText: string = INPUT_TEXT,
  patternText: string = INPUT_PATTERN,
): Plan {
  const text = parseText(textText);
  const pattern = parsePattern(patternText);
  const context = contextFor(text, pattern);

  const { trace } = runProgram({
    title: "76. Minimum Window Substring",
    input: text + ", " + pattern,
    source: SOURCE,
    entry: ENTRY,
    args: [text, pattern],
    watch: WATCH,
    notes: NOTES,
    context,
    format,
  });

  return toPlan(trace, {
    id: "minimum-window-substring-76",
    views: VIEWS,
    layout: LAYOUT,
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "window",
  label: "A Window That Slides",
  summary:
    "Grow a window over the text until it holds every letter the pattern needs, then shrink it from the left while it still does, remembering the shortest one seen.",
  build: (values) => buildPlan(values.text ?? "", values.pattern ?? ""),
  setup: (values) => {
    const text = parseText(values.text ?? "");
    const pattern = parsePattern(values.pattern ?? "");
    return { args: [text, pattern], context: contextFor(text, pattern), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
  state: STATE,
};
