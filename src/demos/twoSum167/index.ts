/**
 * 167. Two Sum II - Input Array Is Sorted. Two approaches, so the chip row shows.
 *
 * The problem file owns the fields and the two ways of solving it; each approach
 * owns its own source, notes, C# listing and views.
 */
import type { DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT_NUMBERS, INPUT_TARGET, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as twoPointers } from "./two-pointers";
import { approach as bruteForce } from "./brute-force";

export const demo: DemoSpec = {
  id: "two-sum-167",
  label: "167 · Two Sum II",
  fields: [
    {
      name: "numbers",
      label: "numbers",
      hint: "int[] sorted",
      value: INPUT_NUMBERS.join(", "),
      placeholder: "1, 3, 5, 8, 11, 15",
      wide: true,
    },
    {
      name: "target",
      label: "target",
      hint: "int",
      value: String(INPUT_TARGET),
      placeholder: "19",
    },
  ],
  approaches: [twoPointers, bruteForce],
  provenance,
  examples,
  defaultApproach: twoPointers.id,
  randomValues,
  checkReference,
  noAnswer: (result) => /^\[\s*\]$/.test(result),
};
