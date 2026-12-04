import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "edit-distance-72",
  title: "72 · Edit Distance",
  statement: {
    url: "https://leetcode.com/problems/edit-distance/",
    fetched: false,
  },
  examples: "written here",
  approaches: [
    { id: "table", source: "drafted, reviewed by hand" },
  ],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-04",
  generated: {
    model: "claude-haiku-5-5",
    provider: "opencode",
    promptHash: "75fd7857f483fffcb4551bd7aecee80b65448e27e6f3a186ce02757620a352e4",
    attempts: 3,
    gates: "contract ok, state ok, pointers ok, beats ok, execute ok, differential ok, examples ok, markers ok, readable ok, visib",
  },
};
