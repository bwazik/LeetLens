/**
 * 9. Palindrome Number - one approach, so no chip row.
 *
 * No new view: two arrays and a scalar. The digits row is the number, the second
 * row is rev being built out of its tail, and the two meeting is the answer.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_X, parseX, randomValues } from "./input";
import { contextFor } from "./digits";
import { VIEWS, LAYOUT } from "./views";
import { checkReference } from "./reference";
import { examples } from "./examples";
import { provenance } from "./provenance";
import { formatText as format } from "../../lib/format";

export function buildPlan(xText: string = INPUT_X): Plan {
  const x = parseX(xText);

  const { trace } = runProgram({
    title: "9. Palindrome Number",
    input: String(x),
    source: SOURCE,
    entry: ENTRY,
    args: [x],
    watch: WATCH,
    notes: NOTES,
    context: contextFor(x),
    format,
  });

  return toPlan(trace, {
    id: "palindrome-number-9",
    views: VIEWS,
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "reverse-half",
  label: "reverse the tail",
  summary:
    "Peel digits off the end of x and put them on the front of rev until rev catches up, then compare the two halves: half the digits, and no overflow.",
  build: (values) => buildPlan(values.x ?? ""),
  setup: (values) => {
    const x = parseX(values.x ?? "");
    return { args: [x], context: contextFor(x), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "palindrome-number-9",
  label: "9 · Palindrome Number",
  fields: [{ name: "x", label: "x", hint: "int", value: INPUT_X, placeholder: "12321" }],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
