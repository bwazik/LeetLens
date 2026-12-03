import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "evaluate-reverse-polish-notation-150",
  title: "150 · Evaluate Reverse Polish Notation",
  statement: {
    url: "https://leetcode.com/problems/evaluate-reverse-polish-notation/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "stack-scan", source: "drafted, reviewed by hand" },
    { id: "in-place-cells", source: "drafted, reviewed by hand" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-02",
  generated: {
    model: "claude-haiku-5-5",
    provider: "opencode",
    promptHash: "d695db60ba49958f553ff81989018d469ce3ba5e5e487f15a8f0bfd5c97dde57",
    attempts: 2,
    gates:
      "contract ok, execute ok, differential ok, examples ok, markers ok, goldens ok, csharp skip, mutation ok, lint ok, type",
  },
};
