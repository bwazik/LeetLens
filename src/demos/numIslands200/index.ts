/**
 * 200. Number of Islands - one approach, so no chip row.
 *
 * The grid view is new here; what it exists for is the flood covering an island
 * one cell at a time, and the count only moving on land nothing has reached.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_GRID, parseGrid, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT, LEGEND } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";

export function buildPlan(gridText: string = INPUT_GRID): Plan {
  const grid = parseGrid(gridText);
  const input = grid.map((row) => row.join("")).join(" ");

  const { trace } = runProgram({
    title: "200. Number of Islands",
    input,
    source: SOURCE,
    entry: ENTRY,
    args: [grid],
    watch: WATCH,
    notes: NOTES,
  });

  return toPlan(trace, {
    id: "number-of-islands-200",
    views: VIEWS,
    layout: LAYOUT,
    legend: LEGEND,
    legendLabel: "cells",
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "flood",
  label: "scan, and flood what is new",
  summary:
    "Read every cell once; when land turns up that no island has reached, flood it and count it: O(rows x cols).",
  build: (values) => buildPlan(values.grid ?? ""),
  setup: (values) => ({ args: [parseGrid(values.grid ?? "")] }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "number-of-islands-200",
  label: "200 · Number of Islands",
  fields: [
    {
      name: "grid",
      label: "grid",
      hint: "1 land, 0 water",
      value: INPUT_GRID,
      placeholder: "1100 1001 0011 0100",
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
