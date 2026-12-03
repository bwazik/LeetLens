/**
 * 62. Unique Paths - one approach, so no chip row.
 *
 * No new view: the table is the grid view, and the two arrows into the cell being
 * written are the whole recurrence. The numbers are small enough to read, which is
 * what makes the pattern land: every cell is the sum of the two before it.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import {
  INPUT_M,
  INPUT_N,
  MAX_CELLS,
  MAX_STEPS,
  fitsPicture,
  parseSize,
  randomValues,
} from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT, LEGEND } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";
import { formatText as format } from "../../lib/format";

export function buildPlan(mText: string = INPUT_M, nText: string = INPUT_N): Plan {
  const { m, n } = parseSize(mText, nText);

  if (!fitsPicture(m, n)) {
    throw new Error(
      "That is " +
        String(m) +
        " by " +
        String(n) +
        " = " +
        String(m * n) +
        " cells, and the picture holds " +
        String(MAX_CELLS) +
        ". The answer is still right for any size; try fewer cells to see it.",
    );
  }

  const { trace } = runProgram({
    title: "62. Unique Paths",
    input: mText.trim() + " by " + nText.trim(),
    source: SOURCE,
    entry: ENTRY,
    args: [m, n],
    watch: WATCH,
    notes: NOTES,
    format,
  });

  if (trace.steps.length > MAX_STEPS) {
    throw new Error(
      "That grid needs more than " + String(MAX_STEPS) + " beats to fill. Try fewer cells.",
    );
  }

  return toPlan(trace, {
    id: "unique-paths-62",
    views: VIEWS,
    layout: LAYOUT,
    legend: LEGEND,
    legendLabel: "cells",
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "table",
  label: "a table of ways in",
  summary:
    "Fill a table where each cell is the cell above plus the cell to its left. Every cell once: O(m·n) time and O(m·n) space.",
  build: (values) => buildPlan(values.m ?? "", values.n ?? ""),
  setup: (values) => {
    const { m, n } = parseSize(values.m ?? "", values.n ?? "");
    return { args: [m, n], format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "unique-paths-62",
  label: "62 · Unique Paths",
  fields: [
    { name: "m", label: "m", hint: "rows", value: INPUT_M, placeholder: "3" },
    { name: "n", label: "n", hint: "columns", value: INPUT_N, placeholder: "7" },
  ],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
