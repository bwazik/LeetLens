import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { approachOf, initialValues } from "../../src/lib/demo";
import { demo as FIXTURE } from "./fixtures/twoSum167/index";
import { approachRowsForDemo } from "./approach-rows";

const FIXTURE_DIR = join(process.cwd(), "scripts", "seed", "fixtures", "twoSum167");

describe("approach seed rows (fixture demo)", () => {
  it("stores the plan the folder itself builds for every example", () => {
    const rows = approachRowsForDemo(FIXTURE, FIXTURE_DIR);
    expect(rows.map((row) => row.approachSlug)).toEqual(["two-pointers", "brute-force"]);
    expect(rows[0]?.slug).toBe("two-sum-ii-input-array-is-sorted");

    for (const row of rows) {
      const approach = approachOf(FIXTURE, row.approachSlug);
      expect(row.source).toBe(approach.run.source);
      expect(row.plan.entry).toBe(approach.run.entry);
      expect(row.plan.watch).toEqual(approach.run.watch);
      expect(row.plan.notes).toEqual(approach.run.notes);
      expect(row.plan.isDefault).toBe(row.approachSlug === FIXTURE.defaultApproach);
      // One bundle per demo, carried on its default approach row.
      if (row.plan.isDefault) {
        expect(row.plan.bundleText.length).toBeGreaterThan(1000);
        expect(row.plan.bundleText).toContain("two-sum-167");
      } else {
        expect(row.plan.bundleText).toBe("");
      }
      expect(row.plan.cases).toHaveLength(FIXTURE.examples.length);
      for (const stored of row.plan.cases) {
        const values = { ...initialValues(FIXTURE), ...stored.values };
        expect(stored.values).toEqual(values);
        expect(stored.plan).toEqual(approach.build(stored.values));
      }
      expect(row.beatCount).toBe(row.plan.cases[0]?.plan.steps.length);
      expect(row.byteSize).toBeGreaterThan(0);
      expect(row.sourceHash).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it("hashes stably: the same demo yields the same source hash", () => {
    const first = approachRowsForDemo(FIXTURE, FIXTURE_DIR).map((row) => row.sourceHash);
    const second = approachRowsForDemo(FIXTURE, FIXTURE_DIR).map((row) => row.sourceHash);
    expect(second).toEqual(first);
  });
});
