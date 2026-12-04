/**
 * 72. Edit Distance - one approach, a table of prefix distances.
 *
 * The table is the whole lesson: each cell is the cheapest edit between two
 * prefixes, built from the neighbours already filled in. One approach, so the
 * chip row has a single entry.
 */
import type { DemoSpec } from "../../lib/demo";
import { provenance } from "./provenance";
import { examples } from "./examples";
import { INPUT_WORD1, INPUT_WORD2, MAX_LEN, randomValues } from "./input";
import { checkReference } from "./reference";
import { approach as table } from "./table";

export const demo: DemoSpec = {
  id: "edit-distance-72",
  label: "72 · Edit Distance",
  fields: [
    {
      name: "word1",
      label: "word1",
      hint: "lowercase a to z, at most " + String(MAX_LEN) + " letters",
      value: INPUT_WORD1,
      placeholder: "horse",
    },
    {
      name: "word2",
      label: "word2",
      hint: "lowercase a to z, at most " + String(MAX_LEN) + " letters",
      value: INPUT_WORD2,
      placeholder: "ros",
    },
  ],
  approaches: [table],
  defaultApproach: table.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
