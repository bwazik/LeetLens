/**
 * 150. Evaluate Reverse Polish Notation: two approaches, so the chip row shows.
 *
 * The pair is the lesson: a separate stack takes the operands and results on its
 * own, while reusing the token row as the stack does the same job in place with a
 * write pointer. Same tokens, two different places to keep the running values.
 */
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT_TOKENS, MAX_TOKENS, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as stackScan } from "./stack-scan";
import { approach as inPlaceCells } from "./in-place-cells";

/** Strips JSON-style brackets, quotes and backslashes so the typed list reads as plain comma text. */
function plainValues(values: Record<string, string>): Record<string, string> {
  return { ...values, tokens: (values.tokens ?? "").replace(/[[\]"\\]/g, "") };
}

const stackScanApproach: ApproachSpec = {
  ...stackScan,
  build: (values) => stackScan.build(plainValues(values)),
  setup: (values) => stackScan.setup(plainValues(values)),
};

const inPlaceCellsApproach: ApproachSpec = {
  ...inPlaceCells,
  build: (values) => inPlaceCells.build(plainValues(values)),
  setup: (values) => inPlaceCells.setup(plainValues(values)),
};

export const demo: DemoSpec = {
  id: "evaluate-reverse-polish-notation-150",
  label: "150 · Evaluate Reverse Polish Notation",
  fields: [
    {
      name: "tokens",
      label: "tokens",
      hint: "comma-separated, up to " + String(MAX_TOKENS),
      value: INPUT_TOKENS,
      placeholder: "2, 1, +, 3, *",
    },
  ],
  approaches: [stackScanApproach, inPlaceCellsApproach],
  defaultApproach: stackScanApproach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
