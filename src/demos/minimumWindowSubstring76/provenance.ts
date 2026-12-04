import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "minimum-window-substring-76",
  title: "76 · Minimum Window Substring",
  statement: {
    url: "https://leetcode.com/problems/minimum-window-substring/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "window", source: "drafted, reviewed by hand" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-04",
  generated: {
    model: "claude-haiku-5-5",
    provider: "opencode",
    promptHash: "1f275fb2500057bf9886489aa51264474b4ff61e4bb87f406c77fd6a49526e70",
    attempts: 2,
    gates: "contract ok, state ok, pointers ok, beats ok, execute ok, differential ok, examples ok, markers ok, readable ok, visib",
  },
};
