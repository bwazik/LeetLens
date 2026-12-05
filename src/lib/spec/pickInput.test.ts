import { describe, expect, it } from "vitest";
import spec11 from "../../problems/11-container-with-most-water/spec.json";
import facts11 from "../../problems/11-container-with-most-water/facts.json";
import { ProblemSpecSchema } from "./schema";
import { specToDemo } from "./specToDemo";
import type { ProblemFacts } from "../../../scripts/leetcode/facts";

const problem = ProblemSpecSchema.parse(spec11);
const facts = facts11 as unknown as ProblemFacts;

describe("the default input", () => {
  it("is the first example's values unless the picker is asked for", () => {
    const demo = specToDemo(problem, facts, { verified: "2026-12-06" });
    const first = facts.examples[0]!;
    for (const field of demo.fields)
      expect(field.value).toBe(JSON.stringify(first.args[field.name]));
    expect(demo.inputShort).toBeUndefined();
  });

  it("comes from the picker for a new draft, and the walk it buys is a real one", () => {
    const demo = specToDemo(problem, facts, { verified: "2026-12-06", pickInput: true });
    expect(demo.inputShort).toBe(false);
    const values = Object.fromEntries(demo.fields.map((f) => [f.name, f.value]));
    const steps = demo.approaches[0]!.build(values).steps.length;
    expect(steps).toBeGreaterThanOrEqual(5);
  });

  it("is the same on every build, so a recorded golden does not drift", () => {
    const a = specToDemo(problem, facts, { verified: "2026-12-06", pickInput: true });
    const b = specToDemo(problem, facts, { verified: "2026-12-06", pickInput: true });
    expect(a.fields).toEqual(b.fields);
  });
});
