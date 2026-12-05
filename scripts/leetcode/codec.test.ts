import { describe, expect, it } from "vitest";
import { isKnownType, NeedsFacts, outOfV1Reason, parseValue } from "./codec";

function reasonOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    if (error instanceof NeedsFacts) return error.reason;
    throw error;
  }
  return "no error";
}

describe("codec: scalars", () => {
  it("reads integer, long and double as JSON numbers", () => {
    expect(parseValue("integer", "49")).toBe(49);
    expect(parseValue("integer", "-3")).toBe(-3);
    expect(parseValue("long", "9007199254740991")).toBe(9007199254740991);
    expect(parseValue("double", "5.00000")).toBe(5);
    expect(parseValue("double", "-0.5")).toBe(-0.5);
  });
  it("refuses a long beyond 2^53 and a fraction given as integer", () => {
    expect(reasonOf(() => parseValue("long", "9007199254740993"))).toBe("long-too-big");
    expect(reasonOf(() => parseValue("integer", "1.5"))).toBe("bad-value");
  });
  it("reads booleans only as true or false", () => {
    expect(parseValue("boolean", "true")).toBe(true);
    expect(parseValue("boolean", " false ")).toBe(false);
    expect(reasonOf(() => parseValue("boolean", "True"))).toBe("bad-value");
  });
  it("reads strings and one-character characters", () => {
    expect(parseValue("string", '"aaabcbc"')).toBe("aaabcbc");
    expect(parseValue("character", '"a"')).toBe("a");
    expect(reasonOf(() => parseValue("character", '"ab"'))).toBe("bad-value");
    expect(reasonOf(() => parseValue("string", "abc"))).toBe("bad-value");
  });
});

describe("codec: arrays and lists", () => {
  it("reads flat and nested arrays", () => {
    expect(parseValue("integer[]", "[1,8,6]")).toEqual([1, 8, 6]);
    expect(parseValue("integer[]", "[]")).toEqual([]);
    expect(parseValue("integer[][]", "[[1,3,1],[1,5,1]]")).toEqual([
      [1, 3, 1],
      [1, 5, 1],
    ]);
    expect(parseValue("string[]", '["a","b"]')).toEqual(["a", "b"]);
    expect(parseValue("character[][]", '[["a","b"],["c","d"]]')).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });
  it("reads list<...> return types", () => {
    expect(parseValue("list<integer>", "[1,2]")).toEqual([1, 2]);
    expect(parseValue("list<list<integer>>", "[[1],[2,3]]")).toEqual([[1], [2, 3]]);
    expect(parseValue("list<string>", '["x"]')).toEqual(["x"]);
  });
  it("checks every element's type", () => {
    expect(reasonOf(() => parseValue("integer[]", '[1,"2"]'))).toBe("bad-value");
    expect(reasonOf(() => parseValue("integer[]", "5"))).toBe("bad-value");
    expect(reasonOf(() => parseValue("integer[]", "[1,"))).toBe("bad-value");
  });
});

describe("codec: unknown and out-of-v1 types", () => {
  it("stops on an unknown type instead of guessing", () => {
    expect(isKnownType("Node")).toBe(false);
    expect(isKnownType("integer[][][]")).toBe(true);
    expect(isKnownType("widget[]")).toBe(false);
    expect(reasonOf(() => parseValue("Node", "[]"))).toBe("unknown-type");
    expect(reasonOf(() => parseValue("widget[]", "[]"))).toBe("unknown-type");
  });
  it("parses ListNode and TreeNode as plain arrays and flags them", () => {
    expect(parseValue("ListNode", "[1,2,4]")).toEqual([1, 2, 4]);
    expect(parseValue("TreeNode", "[5,4,null,11]")).toEqual([5, 4, null, 11]);
    expect(outOfV1Reason("ListNode")).toMatch(/node harness/);
    expect(outOfV1Reason("TreeNode")).toMatch(/M8/);
    expect(outOfV1Reason("void")).toMatch(/in-place/);
    expect(outOfV1Reason("integer[]")).toBeUndefined();
    expect(outOfV1Reason("list<TreeNode>")).toMatch(/M8/);
  });
});
