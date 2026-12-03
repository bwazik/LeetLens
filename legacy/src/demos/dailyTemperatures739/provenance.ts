import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "daily-temperatures-739",
  title: "739 · Daily Temperatures",
  statement: {
    url: "https://leetcode.com/problems/daily-temperatures/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "brute-force-scan", source: "drafted, reviewed by hand" },
    { id: "monotonic-stack", source: "drafted, reviewed by hand" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-03",
  generated: {
    model: "claude-haiku-5-5",
    provider: "opencode",
    promptHash: "d458e4be89d2f6b404a15b8ca4e40719992a17423373b6ca6d3b4a6e3c305e37",
    attempts: 1,
    gates:
      "contract ok, execute ok, differential ok, examples ok, markers ok, goldens ok, csharp skip, mutation ok, lint ok, type",
  },
};
