import { describe, expect, it } from "vitest";
import { demo as demo394 } from "./decodeString394";
import { demo as demo167 } from "./twoSum167";
import { demo as demo112 } from "./pathSum112";
import { demo as demo102 } from "./tree102";
import { demo as demo700 } from "./searchBst700";
import { demo as demo208 } from "./trie208";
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

/** One captured value, in the shape the plan stores it. */
interface Tagged {
  t: string;
  v?: string | number;
  items?: Tagged[];
}

const strings = (value: unknown): string[] =>
  ((value as Tagged).items ?? []).map((item) => String(item.v));
const numbers = (value: unknown): number[] =>
  ((value as Tagged).items ?? []).map((item) => Number(item.v));

const build112 = (tree: string, target: string) =>
  approachOf(demo112, "carry").build({ tree, target });
const build102 = (tree: string) => approachOf(demo102, "bfs").build({ tree });
const build700 = (values: string, target: string) =>
  approachOf(demo700, "walk").build({ values, target });
const build208 = (words: string, searches: string, prefixes: string) =>
  approachOf(demo208, "build").build({ words, searches, prefixes });

describe("typed input, 112", () => {
  it("reads LeetCode's compact level order, not heap slots", () => {
    // 1, null, 2, null, 3 is a right chain: 1 -> 2 -> 3, so 6 is a path.
    expect(build112("1,null,2,null,3", "6").result).toBe("true");
    expect(build112("1,#,2,#,3", "6").result).toBe("true");
    // The heap reading of that row would hang the 3 under the 2's right slot.
    expect(build112("1,null,2,null,3", "1").result).toBe("false");
  });

  it("takes an empty cell as a missing child, like every tree page", () => {
    expect(build112("1,,2", "3").result).toBe("true");
    expect(build102("1,,2").steps.length).toBeGreaterThan(0);
  });

  it("takes every spelling of the empty tree", () => {
    for (const raw of ["", "[]", "[ ]", "null", "#"]) {
      expect(build112(raw, "0").result, raw).toBe("false");
    }
    expect(build102("").result).toBe("[]");
    expect(build102("null").result).toBe("[]");
  });

  it("enforces the stated node limits, like 102 does", () => {
    expect(build112("1000", "1000").result).toBe("true");
    expect(() => build112("1001", "0")).toThrow(/Keep values between -1000 and 1000/);
    expect(() => build112("0", "-2000")).toThrow(/Keep the target sum between -1000 and 1000/);
  });

  it("refuses a target that is not written as a whole number", () => {
    expect(() => build112("1", "")).toThrow(/Type a target sum/);
    expect(() => build112("1", " ")).toThrow(/Type a target sum/);
    expect(() => build112("1", "-0")).toThrow(/zero; type 0/);
    expect(() => build112("1", "+0")).toThrow(/not a whole number/);
    expect(() => build112("1", "0.0")).toThrow(/not a whole number/);
    expect(() => build112("1", "1e0")).toThrow(/not a whole number/);
    expect(() => build112("1", "0x1")).toThrow(/not a whole number/);
  });

  it("names the format when the row does not fit it", () => {
    expect(() => build112("null,1", "0")).toThrow(/cannot be missing/);
    expect(() => build112("1,null,null,2", "0")).toThrow(/has no parent/);
  });
});

describe("typed input, 700", () => {
  it("takes the problem's own bounds, 1 to 10^7", () => {
    expect(build700("10000000, 5", "5").result).toBe("[5]");
    expect(() => build700("10000001", "5")).toThrow(/Keep values between 1 and 10000000/);
    expect(() => build700("0, 5", "5")).toThrow(/Keep values between 1 and 10000000/);
    expect(() => build700("5, 4", "0")).toThrow(/Keep the value between 1 and 10000000/);
  });
});

describe("typed input, 208", () => {
  it("draws siblings side by side, each with its real parent", () => {
    const plan = build208("ac, ab", "ac", "");
    const split = plan.steps.find((step) => strings(step.vars.chars).length === 4);
    expect(split).toBeDefined();
    if (!split) return;
    // root, a, c, b: c and b are both children of a, not a chain.
    expect(strings(split.vars.chars)).toEqual(["", "a", "c", "b"]);
    expect(numbers(split.vars.parents)).toEqual([-1, 0, 1, 1]);
  });

  it("answers startsWith apart from search", () => {
    expect(build208("apple", "app", "app").result).toBe(
      'search "app" = false, startsWith "app" = true',
    );
    expect(build208("app", "app", "app").result).toBe(
      'search "app" = true, startsWith "app" = true',
    );
  });

  it("refuses capital letters instead of quietly lowercasing them", () => {
    expect(() => build208("App", "app", "")).toThrow(/lowercase letters only/);
  });

  it("says the drawing's limit when it is hit, and what the problem allows", () => {
    expect(() => build208("a".repeat(11), "a", "")).toThrow(/drawing holds 10 \(the problem allows 2000\)/);
    const words = Array.from({ length: 7 }, (_, i) => String.fromCharCode(97 + i) + "x");
    expect(() => build208(words.join(", "), "a", "")).toThrow(/drawing holds 6/);
  });
});
