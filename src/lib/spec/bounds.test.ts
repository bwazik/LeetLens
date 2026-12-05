import { describe, expect, it } from "vitest";
import {
  narrowByExamples,
  numberIn,
  parseBounds,
  PICK_SIZES,
  pickInput,
  PREFERRED_BEATS,
  sampleText,
  sampleValues,
} from "./bounds";

const search = [
  "1 <= nums.length <= 10^4",
  "-10^4 <= nums[i] <= 10^4",
  "All the values of nums are unique.",
  "nums is sorted in ascending order.",
];

const rng = (start: number) => {
  let seed = start;
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
};

describe("numberIn", () => {
  it("reads a power, a plain number and a negative one", () => {
    expect(numberIn("10^4")).toBe(10_000);
    expect(numberIn("-10^4")).toBe(-10_000);
    expect(numberIn("100")).toBe(100);
    expect(numberIn("n")).toBeNull();
  });
});

describe("parseBounds", () => {
  it("reads the length, the value bounds, uniqueness and the sort order", () => {
    const d = parseBounds(search);
    expect(d.lengths.nums).toEqual({ min: 1, max: 10_000 });
    expect(d.values.nums).toEqual({ min: -10_000, max: 10_000 });
    expect(d.unique).toBe(true);
    expect(d.sorted).toBe(true);
    expect(d.unaccounted).toEqual([]);
  });

  it("reads a charset from quoted characters, and from the phrase table", () => {
    expect(parseBounds(["s consists only of the characters '()[]{}'"]).charset).toEqual([
      "(",
      ")",
      "[",
      "]",
      "{",
      "}",
    ]);
    expect(parseBounds(["s consists of lowercase English letters."]).charset).toContain("a");
  });

  it("keeps a line it does not understand, word for word, instead of guessing", () => {
    const d = parseBounds(["the answer fits in a 32-bit integer", "1 <= n <= 10^4"]);
    expect(d.unaccounted).toEqual(["the answer fits in a 32-bit integer"]);
  });

  it("never widens a domain with what the examples show", () => {
    const d = narrowByExamples(parseBounds(["1 <= nums.length <= 10^4"]), [
      { args: { nums: [1, 2, 3] } },
    ]);
    expect(d.lengths.nums?.max).toBe(3);
    expect(d.lengths.nums?.min).toBe(1);
  });
});

describe("the generator", () => {
  const params = [
    { name: "nums", type: "integer[]" },
    { name: "target", type: "integer" },
  ];

  it("obeys the constraints instead of feeding every problem the same array", () => {
    const d = parseBounds(search);
    const random = rng(7);
    for (let i = 0; i < 50; i += 1) {
      const values = sampleValues(params, d, random);
      const nums = JSON.parse(values.nums ?? "[]") as number[];
      expect(nums.length).toBeGreaterThanOrEqual(1);
      expect(nums.length).toBeLessThanOrEqual(8);
      expect([...nums].sort((a, b) => a - b)).toEqual(nums);
      expect(new Set(nums).size).toBe(nums.length);
    }
  });

  it("takes the target from inside the array about half the time", () => {
    const d = parseBounds(search);
    const random = rng(11);
    let inside = 0;
    const total = 200;
    for (let i = 0; i < total; i += 1) {
      const values = sampleValues(params, d, random);
      const nums = JSON.parse(values.nums ?? "[]") as number[];
      if (nums.includes(JSON.parse(values.target ?? "-1"))) inside += 1;
    }
    expect(inside).toBeGreaterThan(total * 0.2);
    expect(inside).toBeLessThan(total * 0.8);
  });

  it("samples a string from its charset", () => {
    const d = parseBounds(["1 <= s.length <= 10^5", "s consists only of the characters '()[]{}'"]);
    const text = JSON.parse(sampleText("string", "s", d, () => 0.5)) as string;
    expect(text.length).toBeGreaterThan(0);
    for (const ch of text) expect("()[]{}").toContain(ch);
  });
});

describe("the input picker", () => {
  const params = [{ name: "nums", type: "integer[]" }];
  const domain = parseBounds(["1 <= nums.length <= 10^5"]);
  const lengthOf = (values: Record<string, string>) =>
    (JSON.parse(values.nums ?? "[]") as number[]).length;

  it("takes the first candidate size that reaches the preferred beat count", () => {
    const pick = pickInput(params, domain, (v) => lengthOf(v), rng(3));
    expect(pick.short).toBe(false);
    expect(pick.steps).toBeGreaterThanOrEqual(PREFERRED_BEATS);
    expect(PICK_SIZES).toContain(pick.size);
  });

  it("returns the best it found, flagged short, when no size reaches it", () => {
    const pick = pickInput(params, domain, (v) => Math.min(4, lengthOf(v)), rng(5));
    expect(pick.short).toBe(true);
    expect(pick.steps).toBe(4);
    // Every size ties on beats, so the tie goes to the size nearest the example's own
    // input: the default input stays close to what the problem shows.
    expect(pick.size).toBe(PICK_SIZES[0]);
  });

  it("skips a candidate that throws instead of failing the run", () => {
    const pick = pickInput(
      params,
      domain,
      (v) => {
        if (lengthOf(v) === 8) throw new Error("no");
        return lengthOf(v);
      },
      rng(9),
    );
    expect(pick.size).not.toBe(8);
    expect(pick.short).toBe(false);
  });
});
