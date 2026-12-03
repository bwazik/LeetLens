import { describe, expect, it } from "vitest";
import { showRows, wholeNumber } from "./input";

describe("wholeNumber", () => {
  it("reads a whole number, negative included", () => {
    expect(wholeNumber("42", "numbers", 100)).toBe(42);
    expect(wholeNumber("-7", "numbers", 100)).toBe(-7);
  });

  it("names the field when the text is not a whole number", () => {
    expect(() => wholeNumber("4.5", "the target", 100)).toThrow(
      '"4.5" is not a whole number for the target.',
    );
    expect(() => wholeNumber("", "k", 100)).toThrow("is not a whole number for k");
  });

  it("refuses a value past the cap, in either direction", () => {
    expect(() => wholeNumber("101", "numbers", 100)).toThrow("Keep numbers between -100 and 100.");
    expect(() => wholeNumber("-101", "numbers", 100)).toThrow("Keep numbers between -100 and 100.");
  });
});

describe("showRows", () => {
  it("writes rows back in the shape the input box takes them", () => {
    expect(
      showRows(
        [
          [1, 2],
          [3, 4],
        ],
        ",",
        " ",
      ),
    ).toBe("1,2 3,4");
    expect(
      showRows(
        [
          [1, 2],
          [3, 4],
        ],
        ", ",
        " / ",
      ),
    ).toBe("1, 2 / 3, 4");
  });
});
