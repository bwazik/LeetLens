import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "min-stack-155",
  title: "155 · Min Stack",
  statement: {
    url: "https://leetcode.com/problems/min-stack/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "second-stack", source: "drafted, reviewed by hand" },
    { id: "pair-stack", source: "drafted, reviewed by hand" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-04",
  generated: {
    model: "gemini-2.5-flash",
    provider: "gemini",
    promptHash: "8343399119ef6a2c5262623ab49a09155276ad5ff6e195345846755b342b2798",
    attempts: 3,
    gates: "contract ok, state ok, pointers ok, beats ok, execute ok, differential ok, examples ok, markers ok, readable ok, visib",
  },
};
