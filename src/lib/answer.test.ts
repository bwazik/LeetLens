import { describe, expect, it } from "vitest";
import { canonicalAnswer, sameAnswer, showAnswer } from "./answer";

describe("sameAnswer: the same answer in another spelling passes", () => {
  it("arrays, whatever the spacing or the quoting", () => {
    expect(sameAnswer("[1, 2, 3]", "[1,2,3]")).toBe(true);
    expect(sameAnswer('["o","l","l","e","h"]', '[ "o", "l", "l", "e", "h" ]')).toBe(true);
    expect(sameAnswer("[o, l, l, e, h]", '["o","l","l","e","h"]')).toBe(true);
  });
  it("what String() writes for an array, against the JSON list", () => {
    expect(sameAnswer("o,l,l,e,h", '["o","l","l","e","h"]')).toBe(true);
    expect(sameAnswer('["h","y","n","o"]', "h,y,n,o")).toBe(true);
    expect(sameAnswer("1,2,3", "[1, 2, 3]")).toBe(true);
    expect(sameAnswer("", "[]")).toBe(true);
  });
  it("nested arrays", () => {
    expect(sameAnswer("[[1,2],[3]]", "[[1, 2], [3]]")).toBe(true);
    expect(sameAnswer("1,2,3", "[[1,2],[3]]")).toBe(true);
  });
  it("objects, with keys in any order", () => {
    expect(sameAnswer('{"a":1,"b":[2]}', '{ "b": [2], "a": 1 }')).toBe(true);
  });
  it("numbers against numeric strings, and booleans", () => {
    expect(sameAnswer("3", '"3"')).toBe(true);
    expect(sameAnswer("3.0", "3")).toBe(true);
    expect(sameAnswer("true", "true")).toBe(true);
    expect(sameAnswer(" 42 \n", "42")).toBe(true);
    expect(sameAnswer("abc", '"abc"')).toBe(true);
  });
});

describe("sameAnswer: a wrong answer still fails", () => {
  it("another element, order or length", () => {
    expect(sameAnswer("[1, 2, 3]", "[1, 2, 4]")).toBe(false);
    expect(sameAnswer("[1, 2, 3]", "[3, 2, 1]")).toBe(false);
    expect(sameAnswer("[1, 2]", "[1, 2, 3]")).toBe(false);
    expect(sameAnswer("o,l,l,e,h", '["h","e","l","l","o"]')).toBe(false);
    expect(sameAnswer("h,y,n", '["h","y","n","o"]')).toBe(false);
  });
  it("nesting that changes the grouping, objects with other values, true against false", () => {
    expect(sameAnswer("[[1,2],[3]]", "[[1],[2,3]]")).toBe(false);
    expect(sameAnswer('{"a":1}', '{"a":2}')).toBe(false);
    expect(sameAnswer("true", "false")).toBe(false);
    expect(sameAnswer("3", "4")).toBe(false);
    expect(sameAnswer("[]", "[0]")).toBe(false);
  });
});

describe("showAnswer and canonicalAnswer", () => {
  it("print both sides of a message in the same shape", () => {
    expect(showAnswer("[o, l]")).toBe('["o","l"]');
    expect(showAnswer('[ "o",  "l" ]')).toBe('["o","l"]');
    expect(showAnswer(" 7 ")).toBe("7");
    expect(canonicalAnswer("[1, 2]")).toBe(canonicalAnswer("[1,2]"));
  });
});
