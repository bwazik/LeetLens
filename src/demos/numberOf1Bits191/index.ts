/**
 * 191. Number of 1 Bits - two approaches, so the chip row shows.
 *
 * The pair is the lesson: clearing the lowest set bit finishes in one beat per 1,
 * reading and shifting takes one beat per bit position. Same row of bits, two
 * different walks through it.
 */
import type { DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT_N, MAX_N, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as clearLowest } from "./clear-lowest";
import { approach as shift } from "./shift";

export const demo: DemoSpec = {
  id: "number-of-1-bits-191",
  label: "191 · Number of 1 Bits",
  fields: [
    {
      name: "n",
      label: "n",
      hint: "0 to " + String(MAX_N),
      value: INPUT_N,
      placeholder: "170",
    },
  ],
  approaches: [clearLowest, shift],
  defaultApproach: clearLowest.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
