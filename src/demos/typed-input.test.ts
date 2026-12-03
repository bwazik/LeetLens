import { describe, expect, it } from "vitest";
import { demo as demo394 } from "./decodeString394";
import { demo as demo167 } from "./twoSum167";
import { approachOf } from "../lib/demo";
import { MAX_INPUT, MAX_REPEAT } from "./decodeString394/input";
import { MAX_NUMBERS } from "./twoSum167/input";

/**
 * What each problem accepts and what it refuses. The messages are the product
 * here: a typed input that cannot be drawn has to say why in plain words.
 */
const build394 = (s: string) => approachOf(demo394, "stack").build({ s });
const build167 = (numbers: string, target: string) =>
  approachOf(demo167, "two-pointers").build({ numbers, target });

describe("typed input, 394", () => {
  it("re-runs the solution on a new string", () => {
    expect(build394("3[a]").result).toBe("aaa");
    expect(build394("2[ab]c").result).toBe("ababc");
  });

  it("rejects input that is not a well-formed encoded string", () => {
    expect(() => build394("")).toThrow(/Type a string/);
    expect(() => build394("2[abc")).toThrow(/never closed/);
    expect(() => build394("abc]")).toThrow(/no opening/);
    expect(() => build394("2abc")).toThrow(/followed by/);
    expect(() => build394("2[AB]")).toThrow(/not allowed/);
  });

  it("caps the input length", () => {
    expect(() => build394("a".repeat(MAX_INPUT + 1))).toThrow(/limit is 40/);
  });

  it("caps a repeat count instead of running it", () => {
    expect(() => build394(String(MAX_REPEAT + 1) + "[a]")).toThrow(/too large/);
  });

  it("caps the decoded size instead of growing a huge string", () => {
    expect(() => build394("30[30[30[ab]]]")).toThrow(/would be 54000 characters/);
  });

  it("keeps a short input drawable", () => {
    expect(build394("a").steps.length).toBeLessThanOrEqual(3);
  });
});

describe("typed input, 167", () => {
  it("re-runs on new numbers and a new target", () => {
    expect(build167("2, 7, 11, 15", "9").result).toBe("[1, 2]");
    expect(build167("[2, 3, 4]", "6").result).toBe("[1, 3]");
  });

  it("rejects numbers that are not whole numbers", () => {
    expect(() => build167("1, x", "9")).toThrow(/not a whole number/);
  });

  it("rejects an unsorted array, because the problem needs it sorted", () => {
    expect(() => build167("3, 1, 2", "4")).toThrow(/sorted ascending/);
  });

  it("rejects a missing target and a missing array", () => {
    expect(() => build167("1, 2", "")).toThrow(/Type a target/);
    expect(() => build167("", "9")).toThrow(/at least two numbers/);
  });

  it("caps the number of values", () => {
    const many = Array.from({ length: MAX_NUMBERS + 1 }, (_, i) => String(i + 1)).join(", ");
    expect(() => build167(many, "3")).toThrow(/limit is 12/);
  });

  it("still draws the no-pair case", () => {
    expect(build167("1, 2, 3, 9", "100").result).toBe("[]");
  });
});
