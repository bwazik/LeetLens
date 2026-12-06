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
  const big = (spec: WalkSpec, id: string, args: unknown[]) => {
    const v = run(spec, args).views.find((x) => x.id === id);
    return v?.kind === "scalar" && v.emphasis === true;
  };
  it("is off unless the spec asks, even for a scalar the run changes", () => {
    expect(big(water, "best", [heights])).toBe(false);
  });
  it("draws the scalar the spec names large", () => {
    const spec: WalkSpec = { ...water, watch: [water.watch[0], { name: "best", emphasis: true }] };
    expect(big(spec, "best", [heights])).toBe(true);
  });
  it("is refused on anything but a scalar", () => {
    const spec: WalkSpec = {
      ...water,
      watch: [{ ...(water.watch[0] as object), emphasis: true } as never, "best"],
    };
    const r = compileWalk(spec, { entry: "maxArea", args: [heights], title: "t", input: "i" });
    expect(r.ok).toBe(false);
  });
});

describe("a beat's reason", () => {
  const why = "The water level is set by the shorter wall.";
  const withWhy: WalkSpec = { ...water, notes: { move: { why } } };

  it("follows what changed, on every beat of that marker, and only those", () => {
    const plan = run(withWhy, [heights]);
    const moves = plan.steps.filter((s) => s.marker === "move");
    expect(moves.length).toBeGreaterThan(0);
    for (const s of moves) expect(s.note.endsWith(why)).toBe(true);
    // The first move beat is "best 0 → 8" and the reason, in that order.
    expect(moves[0].note).toBe("best 0 → 8. " + why);
    for (const s of plan.steps.filter((s) => s.marker !== "move"))
      expect(s.note).not.toContain(why);
  });
  it("is just what changed when the spec carries no reason", () => {
    const plan = run(water, [heights]);
    const moves = plan.steps.filter((s) => s.marker === "move");
    expect(moves[0].note).toBe("best 0 → 8.");
    for (const s of plan.steps) expect(s.note).not.toContain("water level");
  });
  it("keeps the numbers in the note from the run, never from the reason", () => {
    const plan = run(withWhy, [heights]);
    expect(plan.steps.some((s) => /\d/.test(s.note.replace(why, "")))).toBe(true);
    expect(why).not.toMatch(/\d/);
  });
});

describe("view hints", () => {
  const hinted = (spec: WalkSpec, id: string) => {
    const v = run(spec, [heights]).views.find((x) => x.id === id);
    return v && "hint" in v ? v.hint : undefined;
  };
  it("shows no hint unless the spec gives one", () => {
    expect(hinted(water, "best")).toBeUndefined();
  });
  it("carries the spec's hint to the view", () => {
    const spec: WalkSpec = { ...water, watch: [water.watch[0], { name: "best", hint: "int" }] };
    expect(hinted(spec, "best")).toBe("int");
  });
  it("refuses a hint on an array, which has no slot for one", () => {
    const spec: WalkSpec = {
      ...water,
      watch: [{ ...(water.watch[0] as object), hint: "ints" } as never, "best"],
    };
    expect(
      compileWalk(spec, { entry: "maxArea", args: [heights], title: "t", input: "i" }).ok,
    ).toBe(false);
  });
});

describe("a pointer index that never got recorded", () => {
  it("maps to hidden instead of pointing at the first cell", () => {
    // `left` is declared inside the loop, so it does not exist at the beat before it. A
    // missing index reads as 0, which puts the arrow on the first cell and claims the run
    // was there. -1 is the hidden position the renderer already knows.
    const late: WalkSpec = {
      ...water,
      id: "late-pointer",
      code: [
        "function maxArea(height) {",
        "  let best = 0;",
        "  // @step init",
        "  for (let i = 0; i < height.length; i++) {",
        "    let left = 0;",
        "    best = Math.max(best, height[i]);",
        "    // @step seen",
        "  }",
        "  return best;",
        "}",
      ],
      watch: [{ name: "height", overlays: [{ role: "pointer", var: "left" }] }, "best"],
    };
    const plan = run(late, [heights]);
    expect(plan.steps[0]?.vars.left).toEqual({ t: "num", v: -1 });
  });
});
