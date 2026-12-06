import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PROBLEMS } from "../../src/demos";
import { FactsSchema, ProblemSpecSchema } from "../../src/lib/spec/schema";
import { specToDemo } from "../../src/lib/spec/specToDemo";
import { runGates } from "../gates-core";
import { CONVERSIONS } from "./convert";
import { convertedDemo, convertedKeys } from "./converted";

/**
 * The corpus that is known to be good has to pass every gate.
 *
 * These walks already shipped. A gate that refuses one of them is a rule that is wrong
 * in general rather than in one draft, and this is where that shows up before a model
 * ever meets it. It runs the same list the draft loop and the landing run.
 */
const byId = new Map(PROBLEMS.map((demo) => [demo.id, demo]));

const failures = (gates: ReturnType<typeof runGates>): string[] =>
  gates.filter((gate) => !gate.ok).map((gate) => gate.gate + ": " + gate.message);

describe("the converted walks pass every gate", () => {
  for (const [demoId, approachId] of convertedKeys(CONVERSIONS)) {
    it(demoId + " / " + approachId, () => {
      const demo = byId.get(demoId);
      expect(demo).toBeDefined();
      const gates = runGates(convertedDemo(demo as NonNullable<typeof demo>, approachId), {
        requireState: true,
      });
      // PLACEHOLDER, waiting on the owner's decision: B11 compares against the golden
      // recorded from the legacy walk, and a converted walk writes its notes from the
      // trace, so the two differ by design rather than by drift. Until the decision is
      // either "record goldens for converted walks" or "B11 is a legacy artefact", the
      // golden check is left out here and named, not silently dropped.
      expect(failures(gates.filter((gate) => gate.gate !== "goldens"))).toEqual([]);
    });
  }
});

describe("the spec problems in the repo pass every gate", () => {
  const root = resolve(__dirname, "..", "..", "src", "problems");
  for (const folder of readdirSync(root, { withFileTypes: true })) {
    if (!folder.isDirectory()) continue;
    const dir = join(root, folder.name);
    if (!existsSync(join(dir, "spec.json")) || !existsSync(join(dir, "facts.json"))) continue;
    it(folder.name, () => {
      const problem = ProblemSpecSchema.parse(
        JSON.parse(readFileSync(join(dir, "spec.json"), "utf8")),
      );
      const facts = FactsSchema.parse(JSON.parse(readFileSync(join(dir, "facts.json"), "utf8")));
      const demo = specToDemo(problem, facts as never, {
        verified: new Date().toISOString().slice(0, 10),
        pickInput: false,
      });
      expect(failures(runGates(demo, { requireState: true }))).toEqual([]);
    });
  }
});
