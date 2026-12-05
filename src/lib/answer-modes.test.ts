import { describe, expect, it } from "vitest";
import { sameUnder } from "./answer-modes";

describe("exact", () => {
  it("is the repo's one comparison: spelling does not matter, order does", () => {
    expect(sameUnder("exact", "[1, 2]", "[1,2]")).toBe(true);
    expect(sameUnder("exact", "[2,1]", "[1,2]")).toBe(false);
  });
});

describe("unordered", () => {
  it("ignores the order of the list", () => {
    expect(sameUnder("unordered", "[3,1,2]", "[1,2,3]")).toBe(true);
  });
  it("still fails a different element, count or repeat", () => {
    expect(sameUnder("unordered", "[1,2,4]", "[1,2,3]")).toBe(false);
    expect(sameUnder("unordered", "[1,2]", "[1,2,3]")).toBe(false);
    expect(sameUnder("unordered", "[1,1,2]", "[1,2,2]")).toBe(false);
  });
  it("keeps the order inside an inner list", () => {
    expect(sameUnder("unordered", "[[2,1],[3]]", "[[1,2],[3]]")).toBe(false);
  });
});

describe("unordered-nested", () => {
  it("ignores the order of the outer list and of each inner list", () => {
    expect(sameUnder("unordered-nested", "[[3],[2,1]]", "[[1,2],[3]]")).toBe(true);
  });
  it("still fails a different group", () => {
    expect(sameUnder("unordered-nested", "[[1,3],[2]]", "[[1,2],[3]]")).toBe(false);
  });
});

describe("float", () => {
  it("accepts a difference inside 1e-5 and refuses one outside it", () => {
    expect(sameUnder("float", "2.000001", "2")).toBe(true);
    expect(sameUnder("float", "2.001", "2")).toBe(false);
  });
  it("works over a list and keeps its length", () => {
    expect(sameUnder("float", "[1.000001,2]", "[1,2]")).toBe(true);
    expect(sameUnder("float", "[1,2]", "[1,2,3]")).toBe(false);
  });
});

describe("a non-list answer under a list mode falls back to the exact comparison", () => {
  it("compares text as text", () => {
    expect(sameUnder("unordered", "true", "true")).toBe(true);
    expect(sameUnder("unordered", "true", "false")).toBe(false);
  });
});
