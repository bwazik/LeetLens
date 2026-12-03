/**
 * 684. Redundant Connection - one approach, so no chip row.
 *
 * The sets view is new here; what it exists for is the moment an edge's two ends
 * are already in one box, which is what makes that edge the answer.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_EDGES, parseEdges, showEdge, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT, LEGEND } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";

function format(value: unknown): string {
  const edge = value as number[];
  return edge.length === 0 ? "[]" : showEdge(edge);
}

export function buildPlan(edgesText: string = INPUT_EDGES): Plan {
  const edges = parseEdges(edgesText);

  const { trace } = runProgram({
    title: "684. Redundant Connection",
    input: edges.map(([a, b]) => String(a) + "-" + String(b)).join(", "),
    source: SOURCE,
    entry: ENTRY,
    args: [edges],
    watch: WATCH,
    notes: NOTES,
    format,
  });

  return toPlan(trace, {
    id: "redundant-connection-684",
    views: VIEWS,
    layout: LAYOUT,
    legend: LEGEND,
    legendLabel: "nodes",
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "sets",
  label: "merge the sets",
  summary:
    "One set per node, then each edge merges two sets or closes a loop: near-constant time per edge, and no graph to build.",
  build: (values) => buildPlan(values.edges ?? ""),
  setup: (values) => ({ args: [parseEdges(values.edges ?? "")], format }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "redundant-connection-684",
  label: "684 · Redundant Connection",
  fields: [
    {
      name: "edges",
      label: "edges",
      hint: "pairs, like 1-2",
      value: INPUT_EDGES,
      placeholder: "1-2, 2-3, 1-3",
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
