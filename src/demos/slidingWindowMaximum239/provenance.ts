import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "sliding-window-maximum-239",
  title: "239 · Sliding Window Maximum",
  statement: {
    url: "https://leetcode.com/problems/sliding-window-maximum/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "deque", source: "drafted, reviewed by hand" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-04",
  generated: {
    model: "claude-haiku-5-5",
    provider: "opencode",
    promptHash: "e7badf4fd0c55fcada974b83b2703f2d250e49cb6e26ad5e6c1698ea9290a387",
    attempts: 2,
    gates: "contract ok, state ok, pointers ok, beats ok, execute ok, differential ok, examples ok, markers ok, readable ok, visib",
  },
};
