/**
 * 3. Longest Substring Without Repeating Characters - one approach, no chip row.
 *
 * No new view: the string is the array view with a pointer on each edge of the
 * window, and the map of characters to their last index is the reason the left
 * edge can jump in one step instead of walking.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_TEXT, MAX_STEPS, parseText, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT, LEGEND } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";
import { formatText as format } from "../../lib/format";

export function buildPlan(text: string = INPUT_TEXT): Plan {
  const s = parseText(text);

  const { trace } = runProgram({
    title: "3. Longest Substring Without Repeating",
    input: '"' + s + '"',
    source: SOURCE,
    entry: ENTRY,
    args: [s],
    watch: WATCH,
    notes: NOTES,
    format,
  });

  if (trace.steps.length > MAX_STEPS) {
    throw new Error(
      "That string needs more than " +
        String(MAX_STEPS) +
        " beats to walk. Try a shorter one, with more repeats.",
    );
  }

  return toPlan(trace, {
    id: "longest-substring-3",
    views: VIEWS,
    layout: LAYOUT,
    legend: LEGEND,
    legendLabel: "cells",
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "window",
  label: "a window that slides",
  summary:
    "Grow the window at the right; when a character repeats inside it, jump the left edge past the repeat. Each character is visited once: O(n).",
  build: (values) => buildPlan(values.s ?? ""),
  setup: (values) => ({ args: [parseText(values.s ?? "")], format }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "longest-substring-3",
  label: "3 · Longest Substring Without Repeating",
  fields: [
    {
      name: "s",
      label: "s",
      hint: "string, no spaces",
      value: INPUT_TEXT,
      placeholder: "abcabcbb",
      wide: true,
    },
  ],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
