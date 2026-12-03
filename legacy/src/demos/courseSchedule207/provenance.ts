import type { Provenance } from "../../lib/provenance";

/**
 * Where this problem's words came from. The statement is linked, not copied; the
 * examples in the fields are ours.
 */
export const provenance: Provenance = {
  id: "course-schedule-207",
  title: "207 · Course Schedule",
  statement: {
    url: "https://leetcode.com/problems/course-schedule/",
    fetched: false,
  },
  examples: "written here",
  approaches: [{ id: "kahn", source: "written here" }],
  csharp: "mirror of the executed source, checked by hand",
  verified: "2026-12-02",
};
