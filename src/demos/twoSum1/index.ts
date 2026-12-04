/**
 * 1. Two Sum - one approach, so no chip row.
 *
 * The approach file owns its source, views and plan. This file only assembles the
 * demo: the typed fields, the one approach, the worked examples and the checks.
 */
import type { DemoSpec } from "../../lib/demo";
import { approach } from "./brute-force-pairs";
import { INPUT_NUMBERS, INPUT_TARGET, randomValues } from "./input";
import { checkReference } from "./reference";
import { examples } from "./examples";
import { provenance } from "./provenance";

export const demo: DemoSpec = {
  id: "two-sum-1",
  label: "1 · Two Sum",
  fields: [
    {
      name: "nums",
      label: "nums",
      hint: "int[]",
      value: INPUT_NUMBERS.join(", "),
      placeholder: "2, 7, 11, 15",
      wide: true,
    },
    { name: "target", label: "target", hint: "int", value: String(INPUT_TARGET), placeholder: "9" },
  ],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
