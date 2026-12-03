import { describe, expect, it } from "vitest";
import { changedSources, type ViewSpec } from "./plan";
import type { Step } from "./trace";

const views: ViewSpec[] = [
  { kind: "scalar", id: "a", label: "a", source: "a" },
  { kind: "scalar", id: "b", label: "b", source: "b" },
];

const step = (i: number, a: number, b: string): Step => ({
  i,
  line: 1,
  marker: "m",
  note: "n",
  vars: { a: { t: "num", v: a }, b: { t: "str", v: b } },
});

describe("changedSources", () => {
  it("returns nothing when the values are identical", () => {
    expect(changedSources(step(0, 1, "x"), step(1, 1, "x"), views)).toEqual([]);
  });

  it("reports changes in view order, not step order", () => {
    expect(changedSources(step(0, 1, "x"), step(1, 2, "y"), views)).toEqual(["a", "b"]);
  });

  it("treats the first step as all-changed", () => {
    expect(changedSources(undefined, step(0, 1, "x"), views)).toEqual(["a", "b"]);
  });
});
