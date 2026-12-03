import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "number-of-1-bits-191",
  title: "191 · Number of 1 Bits",
  statement: {
    url: "https://leetcode.com/problems/number-of-1-bits/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "clear-lowest", source: "written here" },
    { id: "shift", source: "written here" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-02",
};
