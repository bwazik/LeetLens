/**
 * 851. Loud and Rich - one approach, so no chip row.
 *
 * No new view: the graph is 207's, the stack is 509's, and the answers are the
 * array. The recursion is the story, so the frames are shown, and a memo hit is a
 * beat where nothing goes on the stack.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_QUIET, INPUT_RICHER, parseQuiet, parseRicher, randomValues } from "./input";
import { buildWalk } from "./walk";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";
import { formatList as format } from "../../lib/format";

function contextOf(richer: Array<[number, number]>, quiet: number[]) {
  const walk = buildWalk(richer, quiet);
  return {
    people: quiet.length,
    pairs: richer.length,
    calls: walk.calls,
    labels: walk.labels,
    columns: walk.columns,
    edges: walk.edges,
    statusAt: walk.statusAt,
    framesAt: walk.framesAt,
    labelAt: walk.labelAt,
    callerOf: walk.callerOf,
    needsOf: walk.needsOf,
    valueAt: walk.valueAt,
    answersAt: walk.answersAt,
  };
}

export function buildPlan(
  richerText: string = INPUT_RICHER,
  quietText: string = INPUT_QUIET,
): Plan {
  const quiet = parseQuiet(quietText);
  const richer = parseRicher(richerText, quiet.length);

  const { trace } = runProgram({
    title: "851. Loud and Rich",
    input: "[" + quiet.join(",") + "]",
    source: SOURCE,
    entry: ENTRY,
    args: [richer, quiet],
    watch: WATCH,
    notes: NOTES,
    context: contextOf(richer, quiet),
    format,
  });

  return toPlan(trace, {
    id: "loud-and-rich-851",
    views: VIEWS,
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "memo",
  label: "ask and remember",
  summary:
    "Each person asks everyone richer, and the answer is remembered so nobody is asked twice: one visit per person and per pair, O(n + edges).",
  build: (values) => buildPlan(values.richer ?? "", values.quiet ?? ""),
  setup: (values) => {
    const quiet = parseQuiet(values.quiet ?? "");
    const richer = parseRicher(values.richer ?? "", quiet.length);
    return { args: [richer, quiet], context: contextOf(richer, quiet), format };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "loud-and-rich-851",
  label: "851 · Loud and Rich",
  fields: [
    {
      name: "richer",
      label: "richer",
      hint: "pairs, richer,poorer",
      value: INPUT_RICHER,
      placeholder: "1,0 2,1 3,1",
      wide: true,
    },
    { name: "quiet", label: "quiet", hint: "int[]", value: INPUT_QUIET, placeholder: "3,2,5,4" },
  ],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
