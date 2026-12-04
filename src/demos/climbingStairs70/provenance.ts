import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "climbing-stairs-70",
  title: "70 · Climbing Stairs",
  statement: {
    url: "https://leetcode.com/problems/climbing-stairs/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "plain-recursion", source: "drafted, reviewed by hand" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-04",
  generated: {
    model: "claude-haiku-5-5",
    provider: "opencode",
    promptHash: "645a82253c4d917ccf881e8b407a2cf524e5ebd9dca140dd69c546836c00b585",
    attempts: 3,
    gates: "contract ok, state ok, pointers ok, beats ok, execute ok, differential ok, examples ok, markers ok, readable ok, reach",
  },
};
