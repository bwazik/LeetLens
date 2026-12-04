import { describe, expect, it } from "vitest";
import { parseProblem } from "./problem-ref";

describe("parseProblem", () => {
  it("keeps only the title, not the request after the comma", () => {
    expect(parseProblem("11 Container With Most Water, two pointers")).toEqual({
      number: 11,
      title: "Container With Most Water",
    });
    expect(parseProblem("#64. Minimum Path Sum, dynamic programming on the grid")?.title).toBe(
      "Minimum Path Sum",
    );
  });
  it("keeps a comma inside brackets", () => {
    expect(parseProblem("50 Pow(x, n)")?.title).toBe("Pow(x, n)");
  });
  it("needs a number", () => {
    expect(parseProblem("Container With Most Water")).toBeNull();
  });
});
