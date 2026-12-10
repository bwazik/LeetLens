/**
 * Tests for the gates themselves.
 *
 * A gate that cannot fail is decoration, so the fixture demo (a copy of Two
 * Sum II kept under scripts/seed/fixtures/, since demo folders no longer
 * live in the repo) gets a set of deliberately wrong solutions — an
 * off-by-one, an inverted condition, a lost branch — and every one of them
 * has to be rejected. The last group checks the line attribution against
 * the TypeScript parser on the shapes that broke the old indentation rule.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { DemoSpec } from "../src/lib/demo";
import { demo as FIXTURE } from "./seed/fixtures/twoSum167/index";
import {
  expectedMarkerLine,
  runGates,
  examplesGate,
  visibleGate,
  VIEW_VALUE_KEYS,
} from "./gates-core";
import { scanStatements, statementBefore } from "../src/lib/trace/markers";

const GOLDEN_DIR = join(process.cwd(), "scripts", "seed", "fixtures", "twoSum167", "__golden__");
const SPEC: DemoSpec = FIXTURE;

interface Mutant {
  name: string;
  approach: string;
  from: string;
  to: string;
}

const MUTANTS: Mutant[] = [
  {
    name: "off-by-one: pointer jumps two",
    approach: "two-pointers",
    from: "l = l + 1;",
    to: "l = l + 2;",
  },
  {
    name: "inverted comparison: moves the wrong end",
    approach: "two-pointers",
    from: "if (sum < target) {",
    to: "if (sum > target) {",
  },
  {
    name: "off-by-one: zero-based answer",
    approach: "two-pointers",
    from: "return [l + 1, r + 1];",
    to: "return [l, r];",
  },
  {
    name: "inverted comparison: brute force accepts the wrong pair",
    approach: "brute-force",
    from: "if (sum === target) {",
    to: "if (sum !== target) {",
  },
];

describe("the gates pass on the fixture problem", () => {
  it("every gate passes", () => {
    const gates = runGates(SPEC, { samples: 6, goldenDir: GOLDEN_DIR });
    const failed = gates.filter((gate) => !gate.ok);
    expect(failed.map((gate) => gate.gate + ": " + gate.message)).toEqual([]);
    expect(gates).toHaveLength(12);
  });
});

describe("the gates reject a deliberately wrong solution", () => {
  for (const mutant of MUTANTS) {
    it(mutant.name, () => {
      const source = SPEC.approaches.find((a) => a.id === mutant.approach)?.run.source ?? "";
      expect(source).toContain(mutant.from);
      const mutated = source.replace(mutant.from, mutant.to);
      const gates = runGates(SPEC, {
        sourceOverride: { [mutant.approach]: mutated },
        samples: 8,
        goldenDir: GOLDEN_DIR,
      });
      const failed = gates.filter((gate) => !gate.ok);
      expect(failed.length, "no gate noticed " + mutant.name).toBeGreaterThan(0);
      expect(failed.map((gate) => gate.gate)).not.toContain("markers");
    });
  }
});

describe("a wrong solution and a wrong reference do not vouch for each other", () => {
  it("the examples gate fails them both, where the differential gate passes them", () => {
    const approach = SPEC.approaches[0];
    if (!approach) throw new Error("fixture approach missing");
    // One line off, in the source and in the reference: they agree with each
    // other on every random input, and disagree with the worked examples.
    const source = approach.run.source.replace("if (sum < target) {", "if (sum > target) {");
    expect(source).not.toBe(approach.run.source);
    const gates = runGates(SPEC, {
      sourceOverride: { [approach.id]: source },
      checkReferenceOverride: () => null,
      samples: 6,
      goldenDir: GOLDEN_DIR,
    });
    const byName = (name: string) => gates.find((gate) => gate.gate === name);
    expect(byName("differential")?.ok).toBe(true);
    expect(byName("examples")?.ok).toBe(false);
    expect(byName("examples")?.message).toMatch(/the example says/);
  });
});

describe("a runaway source fails as a sentence, not a hang", () => {
  const approach = SPEC.approaches[0];
  if (!approach) throw new Error("fixture approach missing");
  const run = (source: string, timeoutMs: number) =>
    runGates(SPEC, {
      sourceOverride: { [approach.id]: source },
      timeoutMs,
      samples: 1,
      goldenDir: GOLDEN_DIR,
    }).find((gate) => gate.gate === "execute");

  it("an endless loop with no beats hits the wall clock", () => {
    const started = Date.now();
    const source = approach.run.source.replace(
      "while (l < r) {",
      "while (true) { if (l > r) break; } while (l < r) {",
    );
    expect(source).not.toBe(approach.run.source);
    // The inserted loop has no marker and no condition change: it never ends
    // and never beats, so only the wall clock can stop it. (Break guard keeps
    // the replacement itself from being the thing that hangs the test file.)
    const stuck = source.replace("while (l < r) {", "while (true) {");
    const execute = run(stuck === source ? source : stuck, 300);
    expect(execute?.ok).toBe(false);
    expect(execute?.message).toMatch(/did not finish within 300 ms|step ceiling/);
    expect(Date.now() - started).toBeLessThan(10_000);
  });

  it("an endless loop that beats hits the step ceiling", () => {
    // A source that beats forever: the default input would find its pair and
    // return, so the endless form has to be its own little program.
    const source = [
      "function twoSum(numbers, target) {",
      "  let x = 0;",
      "  while (true) {",
      "    x = x + 1;",
      "    // @step again",
      "  }",
      "  return [];",
      "}",
    ].join("\n");
    const execute = run(source, 3000);
    expect(execute?.ok).toBe(false);
    expect(execute?.message).toMatch(/step ceiling/);
  });
});

describe("a beat's line, per the parser", () => {
  const derived = (source: string, line: number) =>
    statementBefore(scanStatements(source.split("\n")), line - 1) + 1;

  it("attributes a statement spread over several lines to its first line", () => {
    const source = [
      "function f(a) {",
      "  const total = a[0]",
      "    + a[1]",
      "    + a[2];",
      "  // @step summed",
      "  return total;",
      "}",
    ].join("\n");
    expect(derived(source, 5)).toBe(2);
    expect(expectedMarkerLine(source, 5)).toBe(2);
  });

  it("attributes a marker inside an `else` to the `if` that chose it", () => {
    const source = [
      "function f(a) {",
      "  if (a > 0) {",
      "    a = a - 1;",
      "  } else {",
      "    // @step negative",
      "    a = 0;",
      "  }",
      "}",
    ].join("\n");
    expect(derived(source, 5)).toBe(2);
    expect(expectedMarkerLine(source, 5)).toBe(2);
  });

  it("attributes a marker that opens a block to the statement that owns it", () => {
    const source = [
      "function f(a) {",
      "  while (a > 0) {",
      "    // @step loop",
      "    a = a - 1;",
      "  }",
      "  return a;",
      "}",
    ].join("\n");
    expect(derived(source, 3)).toBe(2);
    expect(expectedMarkerLine(source, 3)).toBe(2);
  });
});

describe("the examples gate compares answers, not spellings", () => {
  const first = SPEC.examples[0];
  if (!first) throw new Error("fixture example missing");
  const withResult = (result: string) => ({
    ...SPEC,
    approaches: SPEC.approaches.slice(0, 1),
    examples: [{ ...first, result }],
  });
  const verdict = (result: string) => examplesGate(withResult(result), {});
  const solved = first.result; // e.g. "[1, 2]"

  it("passes the right answer written as compact JSON, quoted items, or a bare list", () => {
    const items = JSON.parse(solved) as number[];
    expect(verdict(solved).ok).toBe(true);
    expect(verdict(JSON.stringify(items)).ok).toBe(true);
    expect(verdict(JSON.stringify(items.map(String))).ok).toBe(true);
    expect(verdict(items.join(",")).ok).toBe(true);
  });

  it("still fails a wrong answer, and prints both sides in one shape", () => {
    const items = JSON.parse(solved) as number[];
    const wrong = verdict(JSON.stringify([...items].reverse().concat(99)));
    expect(wrong.ok).toBe(false);
    expect(wrong.message).toContain("returned " + JSON.stringify(items));
    expect(wrong.message).toContain(
      "the example says " + JSON.stringify([...items].reverse().concat(99)),
    );
  });
});

describe("the contract gate names an unfilled placeholder", () => {
  it("says which {name}, in which note, and what WATCH declares", () => {
    const approach = SPEC.approaches[0];
    if (!approach) throw new Error("fixture approach missing");
    const noted = {
      ...SPEC,
      approaches: [
        {
          ...approach,
          build: (values: Record<string, string>) => {
            const plan = approach.build(values);
            return {
              ...plan,
              steps: plan.steps.map((step) => ({
                ...step,
                note: step.note + " Left: {ghostName}.",
              })),
            };
          },
        },
      ],
    };
    const gate = runGates(noted, { samples: 1, goldenDir: GOLDEN_DIR }).find(
      (g) => g.gate === "contract",
    );
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("{ghostName} is not a name in WATCH");
    expect(gate?.message).toContain(approach.id);
    expect(gate?.message).toMatch(/the note for ".+" \(steps 0, 1/);
    expect(gate?.message).toMatch(/WATCH, which declares only: /);
  });
});

describe("the pointers gate", () => {
  /** A copy of the problem whose every approach draws its rows without pointers. */
  function withoutPointers(spec: DemoSpec): DemoSpec {
    return {
      ...spec,
      approaches: spec.approaches.map((approach) => ({
        ...approach,
        build: (values: Record<string, string>) => {
          const plan = approach.build(values);
          return {
            ...plan,
            views: plan.views.map((view) =>
              view.kind === "array" ? { ...view, pointers: undefined } : view,
            ),
          };
        },
      })),
    };
  }

  it("catches a row the walk indexes that no pointer marks", () => {
    const gate = runGates(withoutPointers(SPEC), {
      requireState: true,
      samples: 1,
      goldenDir: GOLDEN_DIR,
    }).find((entry) => entry.gate === "pointers");
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("draws no pointer");
  });

  it("catches a pointer aimed at a value WATCH never records", () => {
    const blind = {
      ...SPEC,
      approaches: SPEC.approaches.map((approach) => ({
        ...approach,
        build: (values: Record<string, string>) => {
          const plan = approach.build(values);
          return {
            ...plan,
            views: plan.views.map((view) =>
              view.kind === "array"
                ? {
                    ...view,
                    pointers: [
                      ...(view.pointers ?? []),
                      { name: "edge", indexSource: "notWatched" },
                    ],
                  }
                : view,
            ),
          };
        },
      })),
    };
    const gate = runGates(blind, { requireState: true, samples: 1, goldenDir: GOLDEN_DIR }).find(
      (entry) => entry.gate === "pointers",
    );
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("`notWatched`");
    expect(gate?.message).toContain("can never be drawn");
  });

  it("passes on the fixture problem, and checks both approaches", () => {
    const gates = runGates(SPEC, { requireState: true, samples: 1, goldenDir: GOLDEN_DIR });
    const gate = gates.find((entry) => entry.gate === "pointers");
    expect(gate?.ok).toBe(true);
    expect(gate?.message).toContain("indexed rows");
  });
});

describe("the visible gate", () => {
  /** The same problem, with a beat that only rewords the caption after the last one. */
  function withRestatement(spec: DemoSpec): DemoSpec {
    return {
      ...spec,
      approaches: spec.approaches.map((approach) => ({
        ...approach,
        build: (values: Record<string, string>) => {
          const plan = approach.build(values);
          const last = plan.steps[plan.steps.length - 1];
          if (!last) return plan;
          return {
            ...plan,
            steps: [
              ...plan.steps,
              { ...last, i: plan.steps.length, note: "And that is the answer." },
            ],
          };
        },
      })),
    };
  }

  it("catches a beat that draws exactly what the beat before it drew", () => {
    const gate = visibleGate(withRestatement(SPEC));
    expect(gate.ok).toBe(false);
    expect(gate.message).toContain("none of the drawn values changed");
    expect(gate.message).toContain("fold it into the beat that moves");
  });

  it("passes on the fixture problem, and counts the beats it looked at", () => {
    const gate = visibleGate(SPEC);
    expect(gate.ok).toBe(true);
    expect(gate.message).toContain("every one changes a value the picture draws");
  });
});

describe("the list of view value keys is held to the renderer", () => {
  it("every `somethingSource` in plan.ts is known to the gates", () => {
    // A new `somethingSource` on a view must be known here, or the state gate
    // reads a value the view needs as undrawn.
    const source = readFileSync("src/lib/plan.ts", "utf8");
    const keys = [...source.matchAll(/\b([a-zA-Z]+Source)\??:/g)].map((match) => match[1]);
    const missing = [...new Set(keys)].filter((key) => !VIEW_VALUE_KEYS.has(key ?? ""));
    expect(missing).toEqual([]);
  });
});
