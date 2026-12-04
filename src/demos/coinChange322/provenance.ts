import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "coin-change-322",
  title: "322 · Coin Change",
  statement: {
    url: "https://leetcode.com/problems/coin-change/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "bottom-up", source: "drafted, reviewed by hand" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-04",
  generated: {
    model: "claude-haiku-5-5",
    provider: "opencode",
    promptHash: "3542801bcd96eacaa397dee3dcd2e24822d97123ff7840a632ff7dd7c8d38db2",
    attempts: 1,
    gates: "contract ok, state ok, pointers ok, beats ok, execute ok, differential ok, examples ok, markers ok, readable ok, visib",
  },
};
