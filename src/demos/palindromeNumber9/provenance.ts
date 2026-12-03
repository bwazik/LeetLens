import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "palindrome-number-9",
  title: "9 · Palindrome Number",
  statement: {
    url: "https://leetcode.com/problems/palindrome-number/",
    fetched: false,
  },
  examples: "written here",
  approaches: [{ id: "reverse-half", source: "written here" }],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-02",
};
