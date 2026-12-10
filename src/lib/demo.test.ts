import { describe, expect, it } from "vitest";
import { approachOf, initialValues, showsApproachRow, type DemoSpec } from "./demo";
import { demo as FIXTURE } from "../../scripts/seed/fixtures/twoSum167/index";
import type { Plan } from "./plan";

const spec: DemoSpec = {
  id: "demo",
  label: "Demo",
  fields: [
    { name: "a", label: "a", value: "1" },
    { name: "b", label: "b", value: "2" },
  ],
  provenance: {
    id: "demo",
    title: "Demo",
    statement: { url: "https://leetcode.com/problems/demo/", fetched: false },
    examples: "written here",
    approaches: [{ id: "first", source: "written here" }],
    verified: "2026-12-02",
  },
  examples: [{ input: { a: "1", b: "2" }, result: "3" }],
  approaches: [
    {
      id: "first",
      label: "first",
      summary: "",
      build: () => ({}) as Plan,
      setup: () => ({ args: [] }),
      run: { source: "", entry: "", watch: [], notes: {} },
    },
    {
      id: "second",
      label: "second",
      summary: "",
      build: () => ({}) as Plan,
      setup: () => ({ args: [] }),
      run: { source: "", entry: "", watch: [], notes: {} },
    },
  ],
  defaultApproach: "second",
};

describe("demo spec", () => {
  it("starts every field from its default value", () => {
    expect(initialValues(spec)).toEqual({ a: "1", b: "2" });
  });

  it("finds an approach by id, and falls back to the default one", () => {
    expect(approachOf(spec, "first").label).toBe("first");
    expect(approachOf(spec, "nope").label).toBe("second");
  });

  it("draws the chip row only when a problem really has a choice", () => {
    expect(showsApproachRow(spec)).toBe(true);
    expect(showsApproachRow({ ...spec, approaches: [spec.approaches[0]] })).toBe(false);
  });

  it("gives the fixture problem a default approach that exists", () => {
    for (const problem of [FIXTURE]) {
      const ids = problem.approaches.map((approach) => approach.id);
      expect(ids.length, problem.id).toBeGreaterThanOrEqual(1);
      expect(new Set(ids).size, problem.id).toBe(ids.length);
      expect(ids, problem.id).toContain(problem.defaultApproach);
    }
  });
});
