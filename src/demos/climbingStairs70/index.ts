/**
 * 70. Climbing Stairs - one approach so far: plain recursion, which asks the two
 * steps below with no saved results. The call stack shows the repeated work.
 */
import type { DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT_N, MAX_N, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as plainRecursion } from "./plain-recursion";

export const demo: DemoSpec = {
  id: "climbing-stairs-70",
  label: "70 · Climbing Stairs",
  fields: [
    {
      name: "n",
      label: "n",
      hint: "1 to " + String(MAX_N),
      value: INPUT_N,
      placeholder: "5",
    },
  ],
  approaches: [plainRecursion],
  defaultApproach: plainRecursion.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
