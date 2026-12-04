import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "single-number-136",
  title: "136 · Single Number",
  statement: {
    url: "https://leetcode.com/problems/single-number/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "xor", source: "drafted, reviewed by hand" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-04",
  generated: {
    model: "claude-haiku-5-5",
    provider: "opencode",
    promptHash: "d0aca2b5dfe5d65003417f54f2df85edb50e3834082d4b17294a8b454dffbf7f",
    attempts: 2,
    gates: "contract ok, state ok, pointers ok, beats ok, execute ok, differential ok, examples ok, markers ok, readable ok, reach",
  },
};
