/**
 * 76. Minimum Window Substring - one approach, a sliding window.
 *
 * The text is the row of letters; the window is the slice between two pointers.
 * The walk grows the right end until every letter of the pattern is covered, then
 * shrinks the left end while it stays covered, keeping the shortest window seen.
 */
import type { DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT_TEXT, INPUT_PATTERN, MAX_TEXT, MAX_PATTERN, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as slidingWindow } from "./window";

export const demo: DemoSpec = {
  id: "minimum-window-substring-76",
  label: "76 · Minimum Window Substring",
  fields: [
    {
      name: "text",
      label: "text",
      hint: "up to " + String(MAX_TEXT) + " English letters",
      value: INPUT_TEXT,
      placeholder: "ADOBECODEBANC",
    },
    {
      name: "pattern",
      label: "pattern",
      hint: "up to " + String(MAX_PATTERN) + " English letters",
      value: INPUT_PATTERN,
      placeholder: "ABC",
    },
  ],
  approaches: [slidingWindow],
  defaultApproach: slidingWindow.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
