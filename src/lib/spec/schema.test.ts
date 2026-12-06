import { describe, expect, it } from "vitest";
import {
  DraftBundleSchema,
  type DraftBundle,
  FactsSchema,
  issuesOf,
  ProblemSpecSchema,
  specFromDraft,
  WalkSpecSchema,
  type WalkSpec,
} from "./schema";

/** The plan's section 4.4 example, verbatim. */
const problem11: WalkSpec = {
  schema: 1,
  id: "two-pointers",
  label: "Two pointers",
  summary: "Start with the widest container and always move the shorter wall inward.",
  complexity: { time: "O(n)", space: "O(1)" },
  code: [
    "function maxArea(height) {",
    "  let l = 0, r = height.length - 1, best = 0;",
    "  while (l < r) {",
    "    const area = Math.min(height[l], height[r]) * (r - l);",
    "    best = Math.max(best, area);",
    "    // @step measure",
    "    if (height[l] < height[r]) l++; else r--;",
    "  }",
    "  return best;",
    "}",
  ],
  watch: [
    {
      name: "height",
      overlays: [
        { role: "pointer", var: "l" },
        { role: "pointer", var: "r" },
      ],
    },
    "area",
    "best",
  ],
  notes: { measure: { why: "The water level is set by the shorter wall." } },
};

const bad = (patch: Record<string, unknown>) =>
  WalkSpecSchema.safeParse({ ...problem11, ...patch });

describe("WalkSpec", () => {
  it("accepts the plan's problem 11 example", () => {
    expect(WalkSpecSchema.safeParse(problem11).success).toBe(true);
  });
  it("holds beats to a ceiling of 3..40", () => {
    expect(bad({ beats: 40 }).success).toBe(true);
    expect(bad({ beats: 3 }).success).toBe(true);
    expect(bad({ beats: 41 }).success).toBe(false);
    expect(bad({ beats: 2 }).success).toBe(false);
    expect(bad({ beats: 12.5 }).success).toBe(false);
  });
  it("bounds the text fields", () => {
    expect(bad({ label: "ab" }).success).toBe(false);
    expect(bad({ summary: "too short" }).success).toBe(false);
    expect(bad({ id: "Two Pointers" }).success).toBe(false);
  });
  it("allows 1 to 12 watch entries", () => {
    expect(bad({ watch: [] }).success).toBe(false);
    expect(bad({ watch: Array.from({ length: 13 }, (_, i) => "v" + String(i)) }).success).toBe(
      false,
    );
  });
  it("lists the allowed values for a wrong role, kind or tone rule", () => {
    const role = bad({ watch: [{ name: "a", overlays: [{ role: "arrow", var: "i" }] }] });
    const as = bad({ watch: [{ name: "a", as: "heap" }] });
    const tones = bad({ watch: [{ name: "a", tones: "rainbow" }] });
    for (const r of [role, as, tones]) expect(r.success).toBe(false);
    expect(issuesOf(role.error!).join(" ")).toContain("pointer");
    expect(issuesOf(as.error!).join(" ")).toContain("stack");
    expect(issuesOf(tones.error!).join(" ")).toContain("zero-out");
  });
  it("rejects a name that is not a variable in the string form", () => {
    expect(bad({ watch: ["stack.length"] }).success).toBe(false);
  });
  it("takes the clamp flag on an overlay and nothing unknown", () => {
    const ok = bad({
      watch: [{ name: "a", overlays: [{ role: "pointer", var: "i", clamp: true }] }],
    });
    expect(ok.success).toBe(true);
    expect(bad({ extra: 1 }).success).toBe(false);
  });
  it("keeps numbers and braces out of a why", () => {
    for (const why of ["Moves 1 step", "Shows {best}", "x".repeat(141)])
      expect(bad({ notes: { measure: { why } } }).success).toBe(false);
    expect(bad({ notes: { measure: { why: "x".repeat(140) } } }).success).toBe(true);
  });
});

describe("ProblemSpec and the draft reply", () => {
  const draft: DraftBundle = {
    pattern: "Two Pointers",
    compare: "exact",
    reference: ["function reference(height) { return 0; }"],
    approaches: [problem11],
    rule: "Move the shorter wall inward: the area is limited by the shorter side.",
    traces: [{ example: 1, states: ["left = 0, right = 8", "49"] }],
  };
  it("accepts a draft and lists the patterns when one is wrong", () => {
    expect(DraftBundleSchema.safeParse(draft).success).toBe(true);
    const wrong = DraftBundleSchema.safeParse({ ...draft, pattern: "Magic" });
    expect(wrong.success).toBe(false);
    expect(issuesOf(wrong.error!).join(" ")).toContain("Sliding Window");
  });
  it("lists the compare modes", () => {
    const wrong = DraftBundleSchema.safeParse({ ...draft, compare: "close" });
    expect(issuesOf(wrong.error!).join(" ")).toContain("unordered-nested");
  });
  it("needs 1 to 3 approaches with unique ids", () => {
    expect(DraftBundleSchema.safeParse({ ...draft, approaches: [] }).success).toBe(false);
    expect(
      DraftBundleSchema.safeParse({ ...draft, approaches: Array(4).fill(problem11) }).success,
    ).toBe(false);
    expect(
      DraftBundleSchema.safeParse({ ...draft, approaches: [problem11, problem11] }).success,
    ).toBe(false);
  });
  it("rejects detail, draw and expr in a new draft, naming the path", () => {
    const withDetail = structuredClone(draft);
    withDetail.approaches[0]!.notes = { init: { why: "Start wide.", detail: "see {ghost}" } };
    const detail = DraftBundleSchema.safeParse(withDetail);
    expect(detail.success ? [] : issuesOf(detail.error)).toContain(
      "approaches.0.notes.init.detail: detail is not written in a new draft: code fills the numbers from the run, so a note carries only why",
    );
    const withExpr = structuredClone(draft);
    withExpr.approaches[0]!.watch = [{ name: "area", expr: "area" }];
    const expr = DraftBundleSchema.safeParse(withExpr);
    expect(expr.success ? [] : issuesOf(expr.error).join(" ")).toContain(
      "watch.0.expr: expr is not written in a new draft",
    );
    const withDraw = structuredClone(draft);
    withDraw.approaches[0]!.watch = [{ name: "area", draw: false }];
    const draw = DraftBundleSchema.safeParse(withDraw);
    expect(draw.success ? [] : issuesOf(draw.error).join(" ")).toContain(
      "watch.0.draw: draw is not written in a new draft",
    );
  });

  it("lints every string the model writes, with one set of rules", () => {
    const withWhy = (why: string) => {
      const next = structuredClone(draft);
      next.approaches[0]!.notes = { init: { why } };
      const out = DraftBundleSchema.safeParse(next);
      return out.success ? "" : issuesOf(out.error).join(" ");
    };
    expect(withWhy("Start wide.")).toBe("");
    expect(withWhy("Start at index 0.")).toContain("carries a digit");
    expect(withWhy("Start with {wide}.")).toContain("carries a brace");
    expect(withWhy("Start from ''.")).toContain("empty quote or bracket");
    expect(withWhy("x".repeat(121))).toContain("the most is 120");
    const titled = structuredClone(draft);
    titled.approaches[0]!.label = "Two pointers 2";
    const label = DraftBundleSchema.safeParse(titled);
    expect(label.success ? [] : issuesOf(label.error).join(" ")).toContain(
      "the approach label carries a digit",
    );
  });

  it("rejects two beats that carry one reason", () => {
    const twins = structuredClone(draft);
    twins.approaches[0]!.notes = {
      init: { why: "Start with the widest container." },
      "move-left": { why: "Start with the widest container." },
    };
    const out = DraftBundleSchema.safeParse(twins);
    expect(out.success ? [] : issuesOf(out.error).join(" ")).toContain(
      "is the same as the reason for `init`",
    );
  });

  it("keeps accepting them in a legacy spec, which still has to be read", () => {
    const legacy = {
      ...specFromDraft(draft),
      schema: 1,
      number: 11,
      approaches: [
        {
          ...problem11,
          watch: [
            { name: "area", expr: "area" },
            { name: "hidden", draw: false },
          ],
          notes: { init: { why: "Start wide.", detail: "see {area}" } },
        },
      ],
    };
    expect(ProblemSpecSchema.safeParse(legacy).success).toBe(true);
  });

  it("is the same shape as a ProblemSpec without the numbers the code adds", () => {
    expect(specFromDraft(draft).reference).toEqual(draft.reference);
    expect(
      ProblemSpecSchema.safeParse({ ...specFromDraft(draft), schema: 1, number: 11 }).success,
    ).toBe(true);
  });
});

describe("Facts", () => {
  it("accepts what scripts/leetcode writes (a fixture run through factsFromQuestion is covered there)", () => {
    const facts = {
      number: 64,
      slug: "minimum-path-sum",
      title: "Minimum Path Sum",
      difficulty: "Medium",
      url: "https://leetcode.com/problems/minimum-path-sum/",
      signature: {
        name: "minPathSum",
        params: [{ name: "grid", type: "integer[][]" }],
        returns: "integer",
      },
      constraints: ["m == grid.length"],
      examples: [{ args: { grid: [[1]] }, expected: 1 }],
      source: "leetcode-graphql",
      fetchedAt: "2026-12-05T00:00:00.000Z",
    };
    expect(FactsSchema.safeParse(facts).success).toBe(true);
    expect(FactsSchema.safeParse({ ...facts, difficulty: "Hardish" }).success).toBe(false);
  });
});
