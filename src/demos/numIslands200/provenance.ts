import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "number-of-islands-200",
  title: "200 · Number of Islands",
  statement: {
    url: "https://leetcode.com/problems/number-of-islands/",
    fetched: false,
  },
  examples: "written here",
  approaches: [{ id: "flood", source: "written here" }],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-02",
};
