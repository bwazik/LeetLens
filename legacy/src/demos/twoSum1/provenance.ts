import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "two-sum-1",
  title: "1 · Two Sum",
  statement: { url: "https://leetcode.com/problems/two-sum/", fetched: false },
  examples: "written here",
  approaches: [{ id: "hash-map", source: "written here" }],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-02",
};
