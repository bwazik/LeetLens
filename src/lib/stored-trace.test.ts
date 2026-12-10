import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { approachRowsForDemo } from "../../scripts/seed/approach-rows";
import { demo as FIXTURE } from "../../scripts/seed/fixtures/twoSum167/index";
import { approachOf, initialValues } from "./demo";
import { demoFromBundle } from "./stored-trace";

describe("stored demo bundles", () => {
  it("rebuild Two Sum II's plans exactly from the bundled module", () => {
    const fixtureDir = join(process.cwd(), "scripts", "seed", "fixtures", "twoSum167");
    const rows = approachRowsForDemo(FIXTURE, fixtureDir);
    const bundleText = rows.find((row) => row.plan.bundleText !== "")?.plan.bundleText ?? "";
    expect(bundleText).not.toBe("");

    const restored = demoFromBundle("two-sum-ii-input-array-is-sorted", bundleText);
    expect(restored.id).toBe(FIXTURE.id);
    expect(restored.approaches.map((approach) => approach.id)).toEqual(
      FIXTURE.approaches.map((approach) => approach.id),
    );

    for (const example of FIXTURE.examples) {
      const values = { ...initialValues(FIXTURE), ...example.input };
      for (const approach of FIXTURE.approaches) {
        const rebuilt = approachOf(restored, approach.id).build(values);
        const direct = approach.build(values);
        expect(JSON.parse(JSON.stringify(rebuilt)) as unknown).toEqual(
          JSON.parse(JSON.stringify(direct)) as unknown,
        );
      }
    }
  });
});
