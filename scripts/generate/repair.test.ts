import { describe, expect, it } from "vitest";
import facts11 from "../../src/problems/11-container-with-most-water/facts.json";
import { exampleBundle } from "./draft";
import { parseRepair, repairPrompt } from "./repair";

const facts = facts11 as Parameters<typeof repairPrompt>[0];

describe("the repair prompt", () => {
  const prompt = repairPrompt(facts, exampleBundle(), [
    "A2 watch-undeclared (approach two-pointers): nope",
  ]);
  it("carries the earlier draft, the failures and the rules", () => {
    expect(prompt).toContain('"id":"two-pointers"');
    expect(prompt).toContain("A2 watch-undeclared");
    expect(prompt).toContain("NO digits");
    expect(prompt).toContain("ONLY the fields to change");
  });
  it("stays small enough for the smallest tier", () => {
    expect(prompt.length / 3).toBeLessThan(4500);
  });
});

describe("folding a repair into the draft", () => {
  const prev = exampleBundle();

  it("replaces only the field it sends and keeps the rest", () => {
    const r = parseRepair(
      JSON.stringify({
        approaches: [{ id: "two-pointers", summary: "A new one-line summary of this approach." }],
      }),
      prev,
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.bundle.approaches[0].summary).toContain("new one-line");
      expect(r.bundle.approaches[0].code).toEqual(prev.approaches[0].code);
      expect(r.bundle.reference).toEqual(prev.reference);
    }
  });

  it("replaces a list field whole, not by element", () => {
    const watch = ["height", "maxArea"];
    const r = parseRepair(
      JSON.stringify({ approaches: [{ id: "two-pointers", watch, notes: {} }] }),
      prev,
    );
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.bundle.approaches[0].watch).toEqual(watch);
  });

  it("can replace the reference or the pattern alone", () => {
    const r = parseRepair(JSON.stringify({ pattern: "Sliding Window" }), prev);
    expect(r.ok && r.bundle.pattern).toBe("Sliding Window");
  });

  it("judges the merged draft by the same closed schema", () => {
    const r = parseRepair(JSON.stringify({ pattern: "Dynamic Magic" }), prev);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues.join(" ")).toContain("Two Pointers");
  });

  it("refuses a key that is not a field of the draft", () => {
    const r = parseRepair(JSON.stringify({ layout: {} }), prev);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues[0]).toContain("unknown key layout");
  });

  it("refuses an approaches entry without an id", () => {
    const r = parseRepair(JSON.stringify({ approaches: [{ summary: "x" }] }), prev);
    expect(r.ok).toBe(false);
  });

  it("reports a cut-off or unparsable reply", () => {
    expect(parseRepair("{", prev, "length").ok).toBe(false);
    expect(parseRepair("nothing here", prev).ok).toBe(false);
  });

  it("does not change the earlier draft it was given", () => {
    const before = JSON.stringify(prev);
    parseRepair(JSON.stringify({ pattern: "Sliding Window" }), prev);
    expect(JSON.stringify(prev)).toBe(before);
  });
});
