import type { DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT_HEIGHT, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as twoPointers } from "./two-pointers";

export const demo: DemoSpec = {
  id: "container-with-most-water-two-pointers-11",
  label: "11 · Container With Most Water",
  fields: [
    {
      name: "height",
      label: "height",
      hint: "int[]",
      value: INPUT_HEIGHT,
      placeholder: "[1,8,6,2,5,4,8,3,7]",
    },
  ],
  approaches: [twoPointers],
  defaultApproach: twoPointers.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
