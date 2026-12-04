import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "best-time-to-buy-and-sell-stock-121",
  title: "121 · Best Time to Buy and Sell Stock",
  statement: {
    url: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "one-pass", source: "drafted, reviewed by hand" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-04",
  generated: {
    model: "claude-haiku-5-5",
    provider: "opencode",
    promptHash: "2a5d45e0f158d16246926cdd68a4300bfdf39e8388975a586461afbfd1ea5d57",
    attempts: 2,
    gates: "contract ok, state ok, pointers ok, beats ok, execute ok, differential ok, examples ok, markers ok, readable ok, reach",
  },
};
