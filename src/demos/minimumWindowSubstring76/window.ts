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
  let taken = "";
  let dropped = "";
  // @step init
  for (right = 0; right < text.length; right += 1) {
    taken = text.charAt(right);
    if (need.get(taken) > 0) {
      missing = missing - 1;
    }
    need.set(taken, (need.get(taken) ?? 0) - 1);
    // @step take
    while (missing === 0) {
      if (best === "" || right + 1 - left < best.length) {
        best = text.slice(left, right + 1);
      }
      dropped = text.charAt(left);
      need.set(dropped, need.get(dropped) + 1);
      if (need.get(dropped) > 0) {
        missing = missing + 1;
      }
      left = left + 1;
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

function windowOf(text: string, left: number, right: number, started: boolean): string {
  return started && right >= left ? text.slice(left, right + 1) : "(empty)";
}

export const WATCH: WatchEntry[] = [
  { name: "letters", expr: "lettersOf(text)" },
  { name: "left", expr: "left" },
  { name: "right", expr: "right" },
  { name: "need", expr: "need" },
  { name: "best", expr: 'best === "" ? "(none)" : best' },
  { name: "missing", expr: "missing" },
  { name: "taken", expr: "taken" },
  { name: "dropped", expr: "dropped" },
  { name: "window", expr: 'taken === "" ? "(empty)" : windowOf(text, left, right, true)' },
];

export const NOTES: Record<string, string> = {
  init: "Nothing is taken yet. The window is empty and still needs {missing|letter}: the map lists how many of each the pattern asks for.",
  take: "Took {taken} at position {right}. The window is {window}; {missing|letter} still needed.",
  shrink:
    "The window covered every letter, so best is {best}. Dropped {dropped} from the left, which leaves {window} and {missing|letter} still needed.",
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
    windowOf,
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
