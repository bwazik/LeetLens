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
    model: "claude-haiku-5-5",
    provider: "opencode",
    promptHash: "d0686deccaf2ded9e42df5067c05c07638d835aea835e2c66562674f4af83520",
    attempts: 3,
    gates: "contract ok, state ok, pointers ok, beats ok, execute ok, differential ok, examples ok, markers ok, readable ok, reach",
  },
};
