/**
 * 215. Kth Largest Element in an Array - one approach, so no chip row.
 *
 * The seventh shape: a heap drawn as its array and its tree at once, because a
 * heap is both.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import { INPUT_NUMBERS, INPUT_K, parseNumbers, parseK, randomValues } from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";

export function buildPlan(nums: number[] = INPUT_NUMBERS, k: number = INPUT_K): Plan {
  const input = "[" + nums.join(", ") + "], k = " + String(k);
  const { trace } = runProgram({
    title: "215. Kth Largest Element",
    input,
    source: SOURCE,
    entry: ENTRY,
    args: [nums.slice(), k],
    watch: WATCH,
    notes: NOTES,
    format: (value) => String(value),
  });

  return toPlan(trace, {
    id: "kth-largest-element-215",
    views: VIEWS,
    layout: LAYOUT,
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "min-heap",
  label: "a min-heap of size k",
  summary:
    "Keeps the k largest in a min-heap, so the smallest of them - the answer - is the root: O(n log k) time.",
  build: (values) => {
    const nums = parseNumbers(values.numbers ?? "");
    return buildPlan(nums, parseK(values.k ?? "", nums.length));
  },
  setup: (values) => {
    const nums = parseNumbers(values.numbers ?? "");
    return {
      args: [nums, parseK(values.k ?? "", nums.length)],
      format: (value: unknown) => String(value),
    };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "kth-largest-element-215",
  label: "215 · Kth Largest Element",
  fields: [
    {
      name: "numbers",
      label: "numbers",
      hint: "int[]",
      value: INPUT_NUMBERS.join(", "),
      placeholder: "3, 2, 1, 5",
      wide: true,
    },
    { name: "k", label: "k", hint: "int", value: String(INPUT_K), placeholder: "3" },
  ],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
