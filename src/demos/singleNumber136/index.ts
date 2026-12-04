/**
 * 136. Single Number - one approach: XOR every number into one running value.
 *
 * Equal pairs cancel to zero, so the value left at the end is the number that
 * appears once. The list of numbers is typed as one field and the approach is
 * the only chip, so the page shows a single walk through the same row.
 */
import type { DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT_NUMS, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as xorApproach } from "./xor";

/** Drops a surrounding pair of square brackets so "[2,2,1]" and "2, 2, 1" read the same before the parser sees them. */
function withoutBrackets(values: Record<string, string>): Record<string, string> {
  const text = (values.nums ?? "").trim();
  if (text.startsWith("[") && text.endsWith("]")) {
    return { ...values, nums: text.slice(1, -1).trim() };
  }
  return values;
}

const xor = {
  ...xorApproach,
  build: (values: Record<string, string>) => xorApproach.build(withoutBrackets(values)),
  setup: (values: Record<string, string>) => xorApproach.setup(withoutBrackets(values)),
};

export const demo: DemoSpec = {
  id: "single-number-136",
  label: "136 · Single Number",
  fields: [
    {
      name: "nums",
      label: "nums",
      hint: "int[]",
      value: INPUT_NUMS,
      placeholder: "2, 2, 1",
    },
  ],
  approaches: [xor],
  defaultApproach: xor.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
