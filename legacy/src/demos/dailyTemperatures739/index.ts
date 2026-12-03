/**
 * 739. Daily Temperatures - two approaches, so the chip row shows.
 *
 * The pair is the lesson: scanning right for each day is simple but can look at
 * the same days again and again, while a monotonic stack remembers the days still
 * waiting and resolves each one once. Same row of temperatures, two different walks.
 */
import type { DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT_TEMPERATURES, MAX_LENGTH, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as bruteForceScan } from "./brute-force-scan";
import { approach as monotonicStack } from "./monotonic-stack";

export const demo: DemoSpec = {
  id: "daily-temperatures-739",
  label: "739 · Daily Temperatures",
  fields: [
    {
      name: "temperatures",
      label: "temperatures",
      hint: "int[], up to " + String(MAX_LENGTH) + " days",
      value: INPUT_TEMPERATURES,
      placeholder: "73, 74, 75, 71, 69, 72, 76, 73",
    },
  ],
  approaches: [bruteForceScan, monotonicStack],
  defaultApproach: bruteForceScan.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
