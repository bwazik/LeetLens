/**
 * 206. Reverse Linked List - one approach, so no chip row.
 *
 * The sixth shape, and the first drawn as nodes joined by arrows: the list is the
 * canvas, and the flip of one pointer is one beat.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_NUMBERS, buildList, parseNumbers, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";

export function buildPlan(nums: number[] = INPUT_NUMBERS): Plan {
  const input = "[" + nums.join(", ") + "]";
  const { head, nodes } = buildList(nums);

  const { trace } = runProgram({
    title: "206. Reverse Linked List",
    input,
    source: SOURCE,
    entry: ENTRY,
    args: [head],
    watch: WATCH,
    notes: NOTES,
    context: { order: nodes },
    format: (value) => {
      const out: number[] = [];
      let node = value as { value: number; next: unknown } | null;
      while (node) {
        out.push(node.value);
        node = node.next as { value: number; next: unknown } | null;
      }
      return "[" + out.join(", ") + "]";
    },
  });

  return toPlan(trace, {
    id: "reverse-linked-list-206",
    views: VIEWS,
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "walk",
  label: "one walk, pointing back",
  summary:
    "Walks the list once, pointing every node at the one before it: O(n) time, O(1) extra space.",
  build: (values) => buildPlan(parseNumbers(values.numbers ?? "")),
  setup: (values) => ({
    args: [buildList(parseNumbers(values.numbers ?? "")).head],
    format: (value) => {
      const out: number[] = [];
      let node = value as { value: number; next: unknown } | null;
      while (node) {
        out.push(node.value);
        node = node.next as { value: number; next: unknown } | null;
      }
      return "[" + out.join(", ") + "]";
    },
  }),
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "reverse-linked-list-206",
  label: "206 · Reverse Linked List",
  fields: [
    {
      name: "numbers",
      label: "values",
      hint: "int[]",
      value: INPUT_NUMBERS.join(", "),
      placeholder: "1, 2, 3",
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
