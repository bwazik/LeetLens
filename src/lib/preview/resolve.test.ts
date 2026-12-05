import { describe, expect, it } from "vitest";
import { findDemo, stepIndex } from "./resolve";
import type { DemoSpec } from "../demo";

const demo = (id: string) => ({ id }) as DemoSpec;
const problems = [
  demo("container-with-most-water-two-pointers-11"),
  demo("level-order-102"),
  demo("valid-parentheses-20"),
];

describe("findDemo", () => {
  it("takes an exact id before a partial one", () => {
    expect(findDemo(problems, { problem: "level-order-102" })?.id).toBe("level-order-102");
  });

  it("takes part of an id", () => {
    expect(findDemo(problems, { problem: "parentheses" })?.id).toBe("valid-parentheses-20");
  });

  it("takes a problem number", () => {
    expect(findDemo(problems, { number: "20" })?.id).toBe("valid-parentheses-20");
  });

  it("answers undefined when nothing matches", () => {
    expect(findDemo(problems, {})).toBeUndefined();
    expect(findDemo(problems, { problem: "two-sum" })).toBeUndefined();
  });
});

describe("stepIndex", () => {
  it("draws the middle step when asked", () => {
    expect(stepIndex(6, { mid: "1" })).toBe(2);
    expect(stepIndex(1, { mid: "1" })).toBe(0);
  });

  it("clamps a step past the end instead of drawing nothing", () => {
    expect(stepIndex(3, { step: "99" })).toBe(2);
    expect(stepIndex(3, { step: "-4" })).toBe(0);
    expect(stepIndex(3, {})).toBe(0);
    expect(stepIndex(3, { step: "nonsense" })).toBe(0);
  });
});
