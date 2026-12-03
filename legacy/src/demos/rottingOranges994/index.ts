/**
 * 994. Rotting Oranges - one approach, so no chip row.
 *
 * No new view: the grid view for the oranges, the queue view for the BFS. The beat
 * is a minute, not a cell, because the problem's rule is that every fresh orange
 * next to a rotten one rots at the same time.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_GRID, parseGrid, randomValues } from "./input";
import { showRows } from "../../lib/input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT, LEGEND } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";
import { formatText as format } from "../../lib/format";

export function buildPlan(gridText: string = INPUT_GRID): Plan {
  const grid = parseGrid(gridText);

  const { trace } = runProgram({
    title: "994. Rotting Oranges",
    input: showRows(grid, ",", " "),
    source: SOURCE,
    entry: ENTRY,
    args: [grid.map((row) => row.slice())],
    watch: WATCH,
    notes: NOTES,
    format,
  });

  return toPlan(trace, {
    id: "rotting-oranges-994",
    views: VIEWS,
    layout: LAYOUT,
    legend: LEGEND,
    legendLabel: "cells",
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "layers",
  label: "rot one layer a minute",
  summary:
    "Every rotten orange spreads to its fresh neighbours at the same time, so the queue is processed a whole layer at a time. O(rows·cols).",
  build: (values) => buildPlan(values.grid ?? ""),
  setup: (values) => ({
    args: [parseGrid(values.grid ?? "").map((row) => row.slice())],
    format,
  }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "rotting-oranges-994",
  label: "994 · Rotting Oranges",
  fields: [
    {
      name: "grid",
      label: "grid",
      hint: "0 empty, 1 fresh, 2 rotten",
      value: INPUT_GRID,
      placeholder: "2,1,1 1,1,0 0,1,1",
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
