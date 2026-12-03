/**
 * 48. Rotate Image - one approach, so no chip row.
 *
 * The grid view carries a second kind of problem here: not a flood spreading but
 * four cells trading values in one beat, which is what "in place" means. The
 * arcs are the whole point of the picture.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_MATRIX, parseMatrix, randomValues } from "./input";
import { showRows } from "../../lib/input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT, LEGEND } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";

function format(value: unknown): string {
  return showRows(value as number[][], ",", " ");
}

export function buildPlan(matrixText: string = INPUT_MATRIX): Plan {
  const matrix = parseMatrix(matrixText);

  const { trace } = runProgram({
    title: "48. Rotate Image",
    input: matrixText.trim(),
    source: SOURCE,
    entry: ENTRY,
    args: [matrix],
    watch: WATCH,
    notes: NOTES,
    format,
  });

  return toPlan(trace, {
    id: "rotate-image-48",
    views: VIEWS,
    layout: LAYOUT,
    legend: LEGEND,
    legendLabel: "cells",
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "rings",
  label: "four cells trade places",
  summary:
    "Turn one ring at a time, four cells per beat, with a single saved value: O(n^2) time and nothing allocated.",
  build: (values) => buildPlan(values.matrix ?? ""),
  setup: (values) => ({ args: [parseMatrix(values.matrix ?? "")], format }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "rotate-image-48",
  label: "48 · Rotate Image",
  fields: [
    {
      name: "matrix",
      label: "matrix",
      hint: "rows by space, cells by comma",
      value: INPUT_MATRIX,
      placeholder: "1,2,3 4,5,6 7,8,9",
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
