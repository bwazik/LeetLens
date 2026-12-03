import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "longest-substring-3",
  title: "3 · Longest Substring Without Repeating Characters",
  statement: {
    url: "https://leetcode.com/problems/longest-substring-without-repeating-characters/",
    fetched: false,
  },
  examples: "written here",
  approaches: [{ id: "window", source: "written here" }],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-02",
};
