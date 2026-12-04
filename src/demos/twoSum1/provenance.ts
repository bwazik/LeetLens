import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "two-sum-1",
  title: "1 · Two Sum",
  statement: {
    url: "https://leetcode.com/problems/two-sum/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "hash-map", source: "drafted, reviewed by hand" },
    { id: "brute-force-pairs", source: "drafted, reviewed by hand" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-04",
  generated: {
    model: "gemini-2.5-flash",
    provider: "gemini",
    promptHash: "9cf6976fbd9f039ba0c9509bfbd9b2e5bcac5fa826263441fd8113156ab5f0fd",
    attempts: 2,
    gates: "contract ok, state ok, pointers ok, beats ok, execute ok, differential ok, examples ok, markers ok, readable ok, reach",
  },
};
