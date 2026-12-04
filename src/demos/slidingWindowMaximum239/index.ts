/**
 * 239. Sliding Window Maximum. One approach so far: a deque of indexes whose
 * values fall from front to back, so the front is the largest value in the window.
 */
import type { DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT_NUMS, INPUT_K, MAX_LENGTH, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as deque } from "./deque";

export const demo: DemoSpec = {
  id: "sliding-window-maximum-239",
  label: "239 · Sliding Window Maximum",
  fields: [
    {
      name: "nums",
      label: "nums",
      hint: "int[], up to " + String(MAX_LENGTH) + " whole numbers",
      value: INPUT_NUMS,
      placeholder: "1, 3, -1, -3, 5, 3, 6, 7",
    },
    {
      name: "k",
      label: "k",
      hint: "window size, 1 up to the length of nums",
      value: INPUT_K,
      placeholder: "3",
    },
  ],
  approaches: [deque],
  defaultApproach: deque.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
