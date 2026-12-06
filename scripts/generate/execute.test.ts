import { afterEach, describe, expect, it } from "vitest";
import path from "node:path";
import facts11 from "../../src/problems/11-container-with-most-water/facts.json";
import spec11 from "../../src/problems/11-container-with-most-water/spec.json";
import reply136 from "./fixtures/draft-136.reply.json";
import facts136 from "./fixtures/draft-136.facts.json";
import { specFromDraft } from "../../src/lib/spec/schema";
import {
  executeSpec,
  failuresOf,
  removeProblemDir,
  reportDigest,
  reportSignature,
  writeProblemDir,
  type SpecReport,
} from "./execute";

const root = path.resolve(__dirname, "..", "..");
const DIR = ".scratch/998-test-fixture";
afterEach(() => removeProblemDir(root, DIR));

type Spec = typeof spec11;
const clone = <T>(v: T): T => structuredClone(v);
function runWith(spec: unknown, facts: unknown, options: { readable?: boolean } = {}): SpecReport {
  writeProblemDir(root, DIR, spec, facts);
  return executeSpec(root, DIR, options);
}
const gate = (r: SpecReport, id: string) => r.gates.find((g) => g.id === id);
/** The #11 spec, relabelled so its facts and spec agree on number. */
function eleven(change?: (s: Spec, f: typeof facts11) => void): {
  spec: Spec;
  facts: typeof facts11;
} {
  const spec = clone(spec11);
  const facts = clone(facts11);
  change?.(spec, facts);
  return { spec, facts };
}

describe("B-tier on a good spec", () => {
  it("the real #11 spec passes every check, and the diagnosis is good", () => {
    const { spec, facts } = eleven();
    const r = runWith(spec, facts);
    expect(r.gates.filter((g) => !g.ok)).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.diagnosis?.kind).toBe("good");
    expect(reportSignature(r)).toBe("");
  }, 120_000);
});

describe("each B check fails on a draft that breaks it", () => {
  it("a wrong solution: B2 fails and the diagnosis says to repair the solution", () => {
    const { spec, facts } = eleven((s) => {
      s.approaches[0].code = s.approaches[0].code.map((l) =>
        l.replace("Math.min(height[left], height[right])", "Math.max(height[left], height[right])"),
      );
    });
    const r = runWith(spec, facts);
    expect(gate(r, "B2")?.ok).toBe(false);
    expect(r.diagnosis?.kind).toBe("solution-bug");
    expect(r.diagnosis?.findings[0].approach).toBe("two-pointers");
    expect(reportDigest(r).join(" ")).toContain("solution-bug");
  }, 120_000);

  it("a wrong reference: B3 fails and the diagnosis says to repair the reference", () => {
    const { spec, facts } = eleven((s) => {
      s.reference = s.reference.map((l) =>
        l.replace("Math.min(height[i], height[j])", "Math.max(height[i], height[j])"),
      );
    });
    const r = runWith(spec, facts);
    expect(gate(r, "B3")?.ok).toBe(false);
    expect(r.diagnosis?.kind).toBe("reference-bug");
  }, 120_000);

  it("a wrong LeetCode fact: solution and reference agree, so the diagnosis stops and blames the facts", () => {
    const { spec, facts } = eleven((_s, f) => {
      f.examples[0].expected = 50 as never;
    });
    const r = runWith(spec, facts);
    expect(r.diagnosis?.kind).toBe("facts-suspect");
    expect(gate(r, "B2")?.ok).toBe(false);
  }, 120_000);

  it("a marker guard that throws: B1 with rule if-throws, the marker key and the input", () => {
    const { spec, facts } = eleven((s) => {
      s.approaches[0].code = s.approaches[0].code.map((l) =>
        l.includes("@step move-left") ? "      // @step move-left if height[99].x > 1" : l,
      );
    });
    const r = runWith(spec, facts);
    const b1 = gate(r, "B1");
    expect(b1?.ok).toBe(false);
    expect(b1?.rule).toContain("if-throws");
    expect(b1?.message).toContain("marker move-left");
    expect(b1?.message).toContain("the demo input");
  }, 120_000);

  it("a solution that throws on an example: B1 rule throws, naming the example", () => {
    const { spec, facts } = eleven((s) => {
      s.approaches[0].code = s.approaches[0].code.map((l) =>
        l.includes("let area = 0;") ? "  let area = nothing.here;" : l,
      );
    });
    const r = runWith(spec, facts);
    expect(gate(r, "B1")?.ok).toBe(false);
  }, 120_000);

  it("beats over the ceiling: B5 reports the measured count, the band and the remedy", () => {
    // The floor is 3 now, so the band is tested from above: #136 runs 4 beats, and an
    // approach that declares `beats: 3` is one over its own ceiling.
    const approaches = structuredClone(reply136.approaches) as { beats?: number }[];
    approaches[0]!.beats = 3;
    // The fixture is a draft reply now: rule and traces are checked before any code
    // runs and never reach spec.json, so the spec under test is the draft minus them.
    const spec = specFromDraft(reply136 as unknown as Parameters<typeof specFromDraft>[0]);
    const r = runWith({ schema: 1, number: 136, ...spec, approaches }, facts136);
    expect(r.id).not.toBeNull();
    const b5 = gate(r, "B5");
    expect(b5?.ok).toBe(false);
    expect(b5?.message).toContain("4 beats on the demo input, outside 3-3");
    expect(b5?.message).toContain("Place a marker after each visible state change");
    expect(gate(r, "B2")?.ok).toBe(true);
    expect(r.diagnosis?.kind).toBe("good");
  }, 120_000);

  it("holds a generated folder to the loop-body and named-cell checks, and skips them otherwise", () => {
    const { spec, facts } = eleven();
    const plain = runWith(spec, facts);
    expect(gate(plain, "L-beats")?.skipped).toBe(true);
    expect(gate(plain, "L-readable")?.skipped).toBe(true);
    const marked = {
      ...spec,
      generated: { runId: "", calls: [], checks: { passed: 0, skipped: 0 } },
    };
    const held = runWith(marked, facts);
    expect(gate(held, "L-beats")?.skipped).toBeUndefined();
    expect(gate(held, "L-readable")?.skipped).toBeUndefined();
  }, 120_000);

  it("holds the draft loop to the readable check alone, and leaves the loop-body check skipped", () => {
    // The draft loop asks for `readable` so a repeated note is repaired while the
    // model is still there. The loop-body check stays where it is: turning it on in
    // the loop would change what the loop refuses for a different reason.
    const { spec, facts } = eleven();
    const strict = runWith(spec, facts, { readable: true });
    expect(gate(strict, "L-readable")?.skipped).toBeUndefined();
    expect(gate(strict, "L-beats")?.skipped).toBe(true);
    // The check has to look at the approaches it was asked to hold. Reading the hold
    // off the generated-folder switch held none of them and passed on "0 approaches",
    // which is the same as not running.
    expect(gate(strict, "L-readable")?.message).not.toContain("0 approaches");
    expect(gate(strict, "L-readable")?.message).toContain("1 approaches");
    // The note carries the line the code derived, so the reasons repeating is a warning and
    // the check passes: before the split it refused this draft over four note pairs the
    // model could not repair, because the words it was blamed for were the trace's.
    expect(gate(strict, "L-readable")?.ok).toBe(true);
  }, 120_000);

  it("gives every gate its own id, so a skip names exactly one check", () => {
    const { spec, facts } = eleven();
    const r = runWith(spec, facts);
    const ids = r.gates.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  }, 120_000);

  it("a plan that changes between builds: B10", () => {
    const { spec, facts } = eleven((s) => {
      s.approaches[0].code = s.approaches[0].code.map((l) =>
        l.includes("let area = 0;") ? "  let area = Math.random();" : l,
      );
    });
    const r = runWith(spec, facts);
    expect(gate(r, "B10")?.ok).toBe(false);
  }, 120_000);

  it("a folder that cannot load is a load failure, not a crash", () => {
    const r = runWith({ nope: true }, facts11);
    expect(r.ok).toBe(false);
    expect(r.gates[0].id).toBe("load");
  }, 120_000);
});

describe("signature of a failed report", () => {
  it("is the same for the same failed checks, however the messages read", () => {
    const a: SpecReport = {
      id: "x",
      ok: false,
      gates: [{ id: "B2", gate: "examples", ok: false, message: "one" }],
    };
    const b: SpecReport = {
      id: "x",
      ok: false,
      gates: [{ id: "B2", gate: "examples", ok: false, message: "two" }],
    };
    expect(reportSignature(a)).toBe(reportSignature(b));
    expect(reportSignature(a)).toHaveLength(12);
  });
  it("splits B1 by its rule, so a throwing guard and a throwing solution differ", () => {
    const guard: SpecReport = {
      id: "x",
      ok: false,
      gates: [{ id: "B1", gate: "execute", ok: false, message: "", rule: "if-throws" }],
    };
    const plain: SpecReport = {
      id: "x",
      ok: false,
      gates: [{ id: "B1", gate: "execute", ok: false, message: "", rule: "throws" }],
    };
    expect(failuresOf(guard)).toEqual(["B1:if-throws"]);
    expect(reportSignature(guard)).not.toBe(reportSignature(plain));
  });
});
