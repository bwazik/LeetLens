import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "merge-intervals-56",
  title: "56 · Merge Intervals",
  statement: {
    url: "https://leetcode.com/problems/merge-intervals/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "sort-merge", source: "drafted, reviewed by hand" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-04",
  generated: {
    model: "claude-haiku-5-5",
    provider: "opencode",
    promptHash: "dd3b3ded01fa62a1fba70e13e6b60caa36210e6400a4f58a745ec46fd1fe79fb",
    attempts: 2,
    gates: "contract ok, state ok, pointers ok, beats ok, execute ok, differential ok, examples ok, markers ok, readable ok, visib",
  },
};
