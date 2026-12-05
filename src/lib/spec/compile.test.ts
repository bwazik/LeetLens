import { describe, expect, it } from "vitest";
import { compileWalk } from "./compile";
import type { WalkSpec } from "./schema";

const water: WalkSpec = {
  schema: 1,
  id: "two-pointers",
  label: "Two pointers",
  summary: "Start with the widest container and always move the shorter wall inward.",
  complexity: { time: "O(n)", space: "O(1)" },
  code: [
    "function maxArea(height) {",
    "  let left = 0;",
    "  let right = height.length - 1;",
    "  let best = 0;",
    "  // @step init",
    "  while (left < right) {",
    "    const area = Math.min(height[left], height[right]) * (right - left);",
    "    best = Math.max(best, area);",
    "    if (height[left] < height[right]) {",
    "      left = left + 1;",
    "    } else {",
    "      right = right - 1;",
    "    }",
    "    // @step move if left < right",
    "  }",
    "  return best;",
    "}",
  ],
  watch: [
    {
      name: "height",
      overlays: [
        { role: "pointer", var: "left" },
        { role: "pointer", var: "right" },
      ],
    },
    "best",
  ],
};
const heights = [1, 8, 6, 2, 5, 4, 8, 3, 7];
const run = (spec: WalkSpec, args: unknown[], extra: { quote?: boolean } = {}) => {
  const r = compileWalk(spec, {
    entry: spec.code[0].replace(/^function (\w+).*/, "$1"),
    args,
    title: "t",
    input: "in",
    ...extra,
  });
  if (!r.ok) throw new Error(r.stage + ": " + r.errors.join(" | "));
  return r.plan;
};

const echo: WalkSpec = {
  ...water,
  id: "echo",
  code: [
    "function echo(s) {",
    '  let out = "";',
    "  for (let i = 0; i < s.length; i++) {",
    "    out = out + s[i];",
    "    // @step add",
    "  }",
    "  return out;",
    "}",
  ],
  watch: ["out"],
};

describe("the header quote flag", () => {
  it("quotes a string input and a string result", () => {
    expect(run(echo, ["abc"]).quote).toBe(true);
  });
  it("does not quote an array input with a number result", () => {
    expect(run(water, [heights]).quote).toBe(false);
  });
  it("lets the caller say", () => {
    expect(run(echo, ["abc"], { quote: false }).quote).toBe(false);
  });
});

describe("scalar emphasis", () => {
  it("draws a scalar the run changes large, and one it never changes plain", () => {
    const plan = run(water, [heights]);
    const best = plan.views.find((v) => v.id === "best");
    expect(best?.kind === "scalar" && best.emphasis).toBe(true);
    const still: WalkSpec = {
      ...echo,
      code: [...echo.code.slice(0, 1), "  const n = s.length;", ...echo.code.slice(1)],
      watch: ["out", "n"],
    };
    const n = run(still, ["abc"]).views.find((v) => v.id === "n");
    expect(n?.kind === "scalar" && n.emphasis).toBeFalsy();
  });
});

describe("a beat's reason", () => {
  const why = "The water level is set by the shorter wall.";
  const withWhy: WalkSpec = { ...water, notes: { move: { why } } };

  it("follows what changed, on every beat of that marker, and only those", () => {
    const plan = run(withWhy, [heights]);
    const moves = plan.steps.filter((s) => s.marker === "move");
    expect(moves.length).toBeGreaterThan(0);
    for (const s of moves) expect(s.note.endsWith(". " + why)).toBe(true);
    // The first move beat is "best 0 → 8" and the reason, in that order.
    expect(moves[0].note).toBe("left moves 0 → 1, best 0 → 8. " + why);
    for (const s of plan.steps.filter((s) => s.marker !== "move"))
      expect(s.note).not.toContain(why);
  });
  it("is just what changed when the spec carries no reason", () => {
    const plan = run(water, [heights]);
    const moves = plan.steps.filter((s) => s.marker === "move");
    expect(moves[0].note).toBe("left moves 0 → 1, best 0 → 8.");
    for (const s of plan.steps) expect(s.note).not.toContain("water level");
  });
  it("keeps the numbers in the note from the run, never from the reason", () => {
    const plan = run(withWhy, [heights]);
    const last = plan.steps[plan.steps.length - 1];
    expect(last.note).toMatch(/\d/);
    expect(why).not.toMatch(/\d/);
  });
});
