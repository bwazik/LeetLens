import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "container-with-most-water-two-pointers-11",
  title: "11 · Container With Most Water, two pointers",
  statement: {
    url: "https://leetcode.com/problems/container-with-most-water-two-pointers/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "two-pointers", source: "drafted, reviewed by hand" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-04",
  generated: {
    model: "gemini-2.5-flash",
    provider: "gemini",
    promptHash: "d441f19a7b5129332a9dd3c9a2871edc082e58f603177284e5d5e6b76ee3687e",
    attempts: 2,
    gates: "contract ok, state ok, pointers ok, beats ok, execute ok, differential ok, examples ok, markers ok, readable ok, visib",
  },
};
