import { describe, expect, it } from "vitest";
import { analyzeWalk, identifiersOf } from "./analyze";
import type { WalkSpec } from "./schema";

const base: WalkSpec = {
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
  notes: { move: { why: "The shorter wall limits the water." } },
};
const withCode = (edit: (c: string[]) => string[], extra: Partial<WalkSpec> = {}): WalkSpec => ({
  ...base,
  ...extra,
  code: edit([...base.code]),
});
const errors = (spec: WalkSpec) => analyzeWalk(spec, "maxArea").errors.join(" | ");

describe("analyzeWalk", () => {
  it("passes a good walk and reports its markers", () => {
    const a = analyzeWalk(base, "maxArea");
    expect(a.errors).toEqual([]);
    expect(a.keys).toEqual(["init", "move"]);
    expect(a.markers[1]).toMatchObject({ key: "move", line: 14, after: 9, guard: "left < right" });
    expect(a.declared).toEqual(expect.arrayContaining(["height", "left", "right", "best", "area"]));
  });
  it("reports a function that is not there", () => {
    expect(analyzeWalk(base, "other").errors.join()).toContain("no function named other");
  });
  it("reports code that does not parse", () => {
    expect(errors(withCode((c) => [...c.slice(0, 3), "  let = ;", ...c.slice(3)]))).toContain(
      "does not parse",
    );
  });
  it("reports an undefined name and banned names", () => {
    expect(
      errors(withCode((c) => c.map((l) => l.replace("height.length", "heights.length")))),
    ).toContain("heights");
    expect(errors(withCode((c) => [...c.slice(0, 1), "  eval('1');", ...c.slice(1)]))).toContain(
      "eval is not allowed",
    );
    expect(
      errors(withCode((c) => [...c.slice(0, 1), "  const f = [].constructor;", ...c.slice(1)])),
    ).toContain(".constructor");
  });
  it("checks watched names, overlay variables and expressions against the function", () => {
    expect(errors({ ...base, watch: ["nope"] })).toContain("watch nope is not declared");
    expect(
      errors({ ...base, watch: [{ name: "height", overlays: [{ role: "pointer", var: "mid" }] }] }),
    ).toContain("overlay variable mid");
    expect(errors({ ...base, watch: [{ name: "n", expr: "ghost.length" }] })).toContain(
      "expr reads ghost",
    );
    expect(
      analyzeWalk({ ...base, watch: [{ name: "gap", expr: "right - left" }] }, "maxArea").errors,
    ).toEqual([]);
  });
  it("rejects a marker guard that reads an undeclared name", () => {
    expect(
      errors(withCode((c) => c.map((l) => l.replace("if left < right", "if mid < 1")))),
    ).toContain("guard reads mid");
  });
  it("rejects a marker after return, with no statement above, or without a function", () => {
    expect(
      errors(
        withCode((c) => c.flatMap((l) => (l === "  return best;" ? [l, "  // @step late"] : [l]))),
      ),
    ).toContain("sits after a return");
    expect(errors(withCode((c) => ["// @step first", ...c]))).toContain("follows no statement");
  });
  it("rejects notes keys that are not markers, and code with no markers", () => {
    expect(errors({ ...base, notes: { missing: { why: "Nothing here." } } })).toContain(
      "notes.missing",
    );
    expect(errors(withCode((c) => c.filter((l) => !l.includes("@step"))))).toContain(
      "no `// @step",
    );
  });
  it("lets a key repeat inside one approach", () => {
    const a = analyzeWalk(
      withCode((c) => c.map((l) => (l.includes("@step init") ? "  // @step move" : l))),
      "maxArea",
    );
    expect(a.errors).toEqual([]);
    expect(a.markers.map((m) => m.key)).toEqual(["move", "move"]);
    expect(a.keys).toEqual(["move"]);
  });
  it("wants a marker in a loop that changes watched state", () => {
    expect(errors(withCode((c) => c.filter((l) => !l.includes("@step move"))))).toContain(
      "the loop on line 6 changes",
    );
  });
  it("accepts an inner loop inside a loop that holds a marker, but not a bare one", () => {
    const inner = analyzeWalk(
      withCode((c) => [
        ...c.slice(0, 5),
        "  while (left < right) {",
        "    for (let k = 0; k < 2; k += 1) { best = best + k; }",
        "    left = left + 1;",
        "    // @step move",
        "  }",
        "  return best;",
        "}",
      ]),
      "maxArea",
    );
    expect(inner.errors).toEqual([]);
    const bare = analyzeWalk(
      withCode((c) => [
        ...c.slice(0, 5),
        "  for (let k = 0; k < 2; k += 1) { best = best + k; }",
        "  return best;",
        "}",
      ]),
      "maxArea",
    );
    expect(bare.errors.join()).toContain("changes best");
  });
  it("lists a collection the code keeps that nothing draws, as a warning", () => {
    const a = analyzeWalk(
      withCode((c) => [...c.slice(0, 4), "  const seen = [];", "  seen.push(0);", ...c.slice(4)]),
      "maxArea",
    );
    expect(a.unwatched).toEqual(["seen"]);
    expect(a.errors).toEqual([]);
  });
});

describe("identifiersOf", () => {
  it("skips property names, object keys and its own arrow parameters", () => {
    expect(
      identifiersOf("stack.length + arr.map((x) => x + k)[0] + ({ a: j }).a").names.sort(),
    ).toEqual(["arr", "j", "k", "stack"]);
  });
  it("reports an expression that does not parse", () => {
    expect(identifiersOf("1 +").problem).toBeDefined();
  });
});
