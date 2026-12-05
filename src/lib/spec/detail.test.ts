import { describe, expect, it } from "vitest";
import { analyzeWalk } from "./analyze";
import { compileWalk } from "./compile";
import { fillDetail } from "./notes";
import { BeatNoteSchema, WalkSpecSchema, type WalkSpec } from "./schema";

const spec = (over: Partial<WalkSpec> = {}): WalkSpec => ({
  schema: 1,
  id: "tracked",
  label: "Tracked",
  summary: "Sum the numbers and say what each addition made.",
  complexity: { time: "O(n)", space: "O(1)" },
  code: [
    "function total(nums) {",
    "  let sum = 0;",
    "  for (let i = 0; i < nums.length; i += 1) {",
    "    sum += nums[i];",
    "    // @step add",
    "  }",
    "  return sum;",
    "}",
  ],
  watch: [
    "sum",
    { name: "num", expr: "typeof i === 'undefined' ? 0 : nums[i]", draw: false },
    { name: "twice", expr: "sum * 2", draw: false },
  ],
  notes: {
    add: { why: "Each number joins the total.", detail: "added {num}, twice that is {twice}" },
  },
  ...over,
});

describe("tracked-only values and detail", () => {
  it("schema: detail takes placeholders and no typed digits or stray braces", () => {
    expect(BeatNoteSchema.safeParse({ detail: "{a} × {b} = {c}" }).success).toBe(true);
    expect(BeatNoteSchema.safeParse({ detail: "{a} plus 5" }).success).toBe(false);
    expect(BeatNoteSchema.safeParse({ detail: "{a} and {" }).success).toBe(false);
    expect(WalkSpecSchema.safeParse(spec()).success).toBe(true);
  });

  it("analysis: draw false needs an expr and nothing to draw; detail names must be watched", () => {
    expect(analyzeWalk(spec(), "total").errors).toEqual([]);
    const noExpr = spec({ watch: ["sum", { name: "num", draw: false }] });
    expect(analyzeWalk(noExpr, "total").errors.join("\n")).toMatch(/draw: false needs an expr/);
    const labelled = spec({
      watch: ["sum", { name: "num", expr: "sum", draw: false, label: "X" }],
    });
    expect(analyzeWalk(labelled, "total").errors.join("\n")).toMatch(/label has no meaning/);
    const unknown = spec({ notes: { add: { detail: "made {ghost}" } } });
    expect(analyzeWalk(unknown, "total").errors.join("\n")).toMatch(/\{ghost\}.*not a watch entry/);
  });

  it("compile: a tracked value is recorded, not drawn, and the note reads it from the run", () => {
    const c = compileWalk(spec(), { entry: "total", args: [[3, 4]], title: "t", input: "[3, 4]" });
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    expect(c.plan.views.map((v) => v.id)).toEqual(["sum"]);
    const add = c.plan.steps.filter((s) => s.marker === "add").map((s) => s.note);
    expect(add[0]).toBe("Start: sum = 3. added 3, twice that is 6. Each number joins the total.");
    expect(add[1]).toBe("sum 3 → 7. added 4, twice that is 14. Each number joins the total.");
  });

  it("a missing or non-scalar value gives no detail, never a made-up one", () => {
    expect(fillDetail("a {x}", {})).toBeUndefined();
    expect(fillDetail("a {x}", { x: { t: "num", v: 2 } })).toBe("a 2");
  });
});
