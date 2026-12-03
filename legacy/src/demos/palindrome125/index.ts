/**
 * 125. Valid Palindrome - one approach, so no chip row.
 *
 * No new view: this is the array with two pointers again, which is the point of
 * putting it first - the same picture carries a third kind of problem, and the
 * skips are what makes it its own problem rather than 167's.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_TEXT, parseText, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT, LEGEND } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";
import { formatText as format } from "../../lib/format";

export function buildPlan(text: string = INPUT_TEXT): Plan {
  const input = parseText(text);

  const { trace } = runProgram({
    title: "125. Valid Palindrome",
    input: '"' + input + '"',
    source: SOURCE,
    entry: ENTRY,
    args: [input],
    watch: WATCH,
    notes: NOTES,
    format,
  });

  return toPlan(trace, {
    id: "valid-palindrome-125",
    views: VIEWS,
    layout: LAYOUT,
    legend: LEGEND,
    legendLabel: "cells",
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "two-pointers",
  label: "one pointer at each end",
  summary:
    "Walk in from both ends, stepping over anything that is not a letter or a digit: O(n) time and O(1) extra space.",
  build: (values) => buildPlan(values.text ?? ""),
  setup: (values) => ({ args: [parseText(values.text ?? "")], format }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "valid-palindrome-125",
  label: "125 · Valid Palindrome",
  fields: [
    {
      name: "text",
      label: "s",
      hint: "string",
      value: INPUT_TEXT,
      placeholder: "A man, a plan, a canal: Panama",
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
