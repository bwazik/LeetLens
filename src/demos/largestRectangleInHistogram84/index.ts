/**
 * 84. Largest Rectangle in Histogram - two approaches, so the chip row shows.
 *
 * The pair is the lesson: expanding around each bar rescans the histogram for every
 * bar, while the monotonic stack finishes each rectangle once, when a lower bar
 * arrives. Same row of bars, two different walks through it.
 */
import type { DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT_HEIGHTS, MAX_HEIGHT, MAX_LENGTH, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as expandAroundEachBar } from "./expand-around-each-bar";
import { approach as monotonicStack } from "./monotonic-stack";

export const demo: DemoSpec = {
  id: "largest-rectangle-in-histogram-84",
  label: "84 · Largest Rectangle in Histogram",
  fields: [
    {
      name: "heights",
      label: "heights",
      hint: "int[], 1 to " + String(MAX_LENGTH) + " bars, each 0 to " + String(MAX_HEIGHT),
      value: INPUT_HEIGHTS,
      placeholder: "2, 1, 5, 6, 2, 3",
    },
  ],
  approaches: [expandAroundEachBar, monotonicStack],
  defaultApproach: expandAroundEachBar.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
