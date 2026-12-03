import { describe, expect, it } from "vitest";
import { formatList, formatText } from "./format";

describe("formatText", () => {
  it("writes a number, a boolean and a string as they are", () => {
    expect(formatText(42)).toBe("42");
    expect(formatText(true)).toBe("true");
    expect(formatText("ab")).toBe("ab");
  });
});

describe("formatList", () => {
  it("writes a list the way the notes write one", () => {
    expect(formatList([1, 2, 3])).toBe("[1, 2, 3]");
    expect(formatList([])).toBe("[]");
    expect(formatList([-1])).toBe("[-1]");
  });
});
