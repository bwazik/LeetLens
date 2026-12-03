import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "largest-rectangle-in-histogram-84",
  title: "84 · Largest Rectangle in Histogram",
  statement: {
    url: "https://leetcode.com/problems/largest-rectangle-in-histogram/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "expand-around-each-bar", source: "drafted, reviewed by hand" },
    { id: "monotonic-stack", source: "drafted, reviewed by hand" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-03",
  generated: {
    model: "claude-haiku-5-5",
    provider: "opencode",
    promptHash: "8d01ac268629690d16241c9c1698f7744f4a6d365f4218a5831072f19734003b",
    attempts: 2,
    gates:
      "contract ok, state ok, beats ok, execute ok, differential ok, examples ok, markers ok, readable ok, reach ok, goldens ",
  },
};
