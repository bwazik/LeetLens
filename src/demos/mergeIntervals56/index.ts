/**
 * 56. Merge Intervals - one approach: sort by start, then sweep once.
 *
 * The sweep is the lesson: after sorting, each interval either opens a new merged
 * interval or stretches the last one. One approach is enough here, so the chip row
 * holds a single entry.
 */
import type { DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT_INTERVALS, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as sortMerge } from "./sort-merge";

export const demo: DemoSpec = {
  id: "merge-intervals-56",
  label: "56 · Merge Intervals",
  fields: [
    {
      name: "intervals",
      label: "intervals",
      hint: "start,end pairs separated by spaces, e.g. 1,3 2,6 8,10",
      value: INPUT_INTERVALS,
      placeholder: "1,3 2,6 8,10 15,18",
    },
  ],
  approaches: [sortMerge],
  defaultApproach: sortMerge.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
