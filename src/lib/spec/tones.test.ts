import { describe, expect, it } from "vitest";
import { TONES } from "../plan";
import {
  charClass,
  clampIndex,
  contextFor,
  CONTEXT_FUNCTIONS,
  legendFor,
  LEGENDS,
  TONE_KEYS,
  zeroOut,
} from "./tones";
import { TONE_RULES } from "./schema";

describe("char-class", () => {
  it("tones digits, brackets and letters", () => {
    expect(charClass("3[a]2[bc]".split(""))).toEqual([
      "digit",
      "bracket",
      "letter",
      "bracket",
      "digit",
      "bracket",
      "letter",
      "letter",
      "bracket",
    ]);
  });
  it("leaves empty and non-string cells neutral, and a non-array empty", () => {
    expect(charClass(["", 5, null])).toEqual(["", "", ""]);
    expect(charClass("abc")).toEqual([]);
  });
});

describe("zero-out", () => {
  it("fades the cells that are still zero", () => {
    expect(zeroOut([0, 3, 0, 1])).toEqual(["out", "", "out", ""]);
  });
  it("does not fade a missing cell", () => {
    expect(zeroOut([undefined, "0"])).toEqual(["", ""]);
  });
});

describe("clamp", () => {
  it("draws an out-of-range index on the nearest cell", () => {
    expect(clampIndex(-1, 5)).toBe(0);
    expect(clampIndex(5, 5)).toBe(4);
    expect(clampIndex(8, 5)).toBe(4);
    expect(clampIndex(2, 5)).toBe(2);
  });
  it("passes through what is not a number or has no cells", () => {
    expect(clampIndex(undefined, 5)).toBeUndefined();
    expect(clampIndex(3, 0)).toBe(3);
  });
});

describe("compiler-owned context", () => {
  it("has a function for every rule, and every tone it returns is a real tone", () => {
    for (const rule of TONE_RULES)
      expect(CONTEXT_FUNCTIONS[TONE_KEYS[rule]]).toBeTypeOf("function");
    for (const t of [...charClass(["1", "[", "a"]), ...zeroOut([0])])
      expect(TONES as readonly string[]).toContain(t);
  });
  it("builds only the keys asked for and refuses an unknown one", () => {
    expect(Object.keys(contextFor(["__toneZeroOut"]))).toEqual(["__toneZeroOut"]);
    expect(() => contextFor(["tonesOf"])).toThrow("no compiler-owned");
  });
  it("uses `__` names the model cannot declare in a walk", () => {
    for (const key of Object.keys(CONTEXT_FUNCTIONS)) expect(key.startsWith("__")).toBe(true);
  });
});

describe("legend", () => {
  it("explains char-class and nothing else needs one", () => {
    expect(legendFor(["char-class"]).map((e) => e.label)).toEqual(["digit", "bracket", "letter"]);
    expect(legendFor(["zero-out"])).toEqual([]);
    expect(legendFor([undefined])).toEqual([]);
    expect(legendFor(["char-class", "char-class"])).toHaveLength(3);
  });
  it("only names tones the renderer has", () => {
    for (const entries of Object.values(LEGENDS))
      for (const e of entries ?? []) expect(TONES as readonly string[]).toContain(e.tone);
  });
});
