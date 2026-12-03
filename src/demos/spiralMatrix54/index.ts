/**
 * 54. Spiral Matrix - one approach, so no chip row.
 *
 * No new view: the grid view for the matrix and the array for the answer. The beat
 * is one cell, because a cell is what the answer is made of, and the turn is the
 * thing to watch: it happens exactly when the way ahead is blocked.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_GRID, parseGrid, randomValues } from "./input";
import { showRows } from "../../lib/input";
import { VIEWS, LAYOUT, LEGEND } from "./views";
import { checkReference } from "./reference";
import { examples } from "./examples";
import { provenance } from "./provenance";
import { formatList as format } from "../../lib/format";

export function buildPlan(gridText: string = INPUT_GRID): Plan {
  const grid = parseGrid(gridText);

  const { trace } = runProgram({
    title: "54. Spiral Matrix",
    input: showRows(grid, ", ", " / "),
    source: SOURCE,
    entry: ENTRY,
    args: [grid],
    watch: WATCH,
    notes: NOTES,
    format,
  });

  return toPlan(trace, {
    id: "spiral-matrix-54",
    views: VIEWS,
    layout: LAYOUT,
    legend: LEGEND,
    legendLabel: "cells",
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "turn-right",
  label: "walk and turn right",
  summary:
    "Keep a heading and a grid of what has been taken, and turn right whenever the next cell is off the grid or already taken: one visit per cell, O(rows·cols).",
  build: (values) => buildPlan(values.grid ?? ""),
  setup: (values) => ({ args: [parseGrid(values.grid ?? "")], format }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "spiral-matrix-54",
  label: "54 · Spiral Matrix",
  fields: [
    {
      name: "grid",
      label: "matrix",
      hint: "rows by space, cells by comma",
      value: INPUT_GRID,
      placeholder: "1,2,3 4,5,6",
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
