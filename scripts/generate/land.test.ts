import { describe, expect, it } from "vitest";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import facts11 from "../../src/problems/11-container-with-most-water/facts.json";
import { exampleBundle } from "./draft";
import {
  checkOutcomes,
  INDEX_FILE,
  assertLoopCovered,
  goldenNames,
  landProblem,
  renderIndex,
} from "./land";
import { withIdInPattern } from "./register";
import type { SpecReport } from "./execute";

const passing: SpecReport = {
  id: "container-with-most-water-11",
  ok: true,
  gates: [{ id: "B11", gate: "goldens", ok: true, message: "match" }],
  diagnosis: { kind: "good", findings: [] },
};
/** A report that passed, with one check skipped for a reason of its own. */
const withSkip = (id: string): SpecReport => ({
  id: "container-with-most-water-11",
  ok: true,
  gates: [
    { id: "B11", gate: "goldens", ok: true, message: "match" },
    {
      id,
      gate: "differential",
      ok: true,
      skipped: true,
      message: "skipped (unaccounted-constraints): 1 constraint line could not be parsed",
    },
  ],
  diagnosis: { kind: "good", findings: [] },
});
/** A report that passed every check the landing runs, so a landing's own skip stands out. */
const coveredAll: SpecReport = {
  id: "container-with-most-water-11",
  ok: true,
  gates: [
    { id: "B11", gate: "goldens", ok: true, message: "match" },
    { id: "B3", gate: "differential", ok: true, message: "12 runs agree" },
  ],
  diagnosis: { kind: "good", findings: [] },
};
const failing = (message: string): SpecReport => ({
  id: "container-with-most-water-11",
  ok: false,
  gates: [{ id: "B11", gate: "goldens", ok: false, message }],
  diagnosis: { kind: "solution-bug", findings: [] },
});

const facts = facts11 as unknown as Parameters<typeof landProblem>[0]["facts"];
const bundle = exampleBundle();

function repo(folders: string[] = [], index = ""): string {
  const root = mkdtempSync(path.join(tmpdir(), "land-"));
  mkdirSync(path.join(root, "src", "problems"), { recursive: true });
  for (const folder of folders) {
    mkdirSync(path.join(root, "src", "problems", folder), { recursive: true });
    writeFileSync(path.join(root, "src", "problems", folder, "spec.json"), "{}\n");
    writeFileSync(path.join(root, "src", "problems", folder, "facts.json"), "{}\n");
  }
  if (index) writeFileSync(path.join(root, INDEX_FILE), index);
  return root;
}

const entry = (n: number, date: string) =>
  "  specToDemo(ProblemSpecSchema.parse(spec" +
  String(n) +
  "), FactsSchema.parse(facts" +
  String(n) +
  '), {\n    verified: "' +
  date +
  '",\n  }),\n';

describe("the landing's coverage invariant", () => {
  it("throws, naming the gate, when the loop skipped a check the landing runs", () => {
    // A check that only runs at landing is a check nobody repaired against. That is
    // a wiring fault, not a draft the model got wrong, so it must not read as a refusal.
    const landing: SpecReport = {
      id: "container-with-most-water-11",
      ok: true,
      gates: [
        { id: "B11", gate: "goldens", ok: true, message: "match" },
        { id: "B3", gate: "differential", ok: true, message: "12 runs agree" },
      ],
      diagnosis: { kind: "good", findings: [] },
    };
    const loop: SpecReport = {
      ...landing,
      gates: [
        { id: "B11", gate: "goldens", ok: true, message: "match" },
        { id: "B3", gate: "differential", ok: true, skipped: true, message: "skipped" },
      ],
    };
    expect(() => assertLoopCovered(loop, landing)).toThrow(/the draft loop skipped B3/);
    // B11 is the one a landing adds: the golden it reads is recorded here.
    expect(() => assertLoopCovered(loop, landing)).not.toThrow(/B11/);
  });
});

describe("the index", () => {
  it("is the committed file, entry for entry", () => {
    // The writer and src/problems/index.generated.ts must agree, or a landing
    // silently rewrites a file a person is looking at.
    expect(renderIndex(process.cwd(), { today: "2000-01-01" })).toBe(
      readFileSync(path.join(process.cwd(), INDEX_FILE), "utf8"),
    );
  });

  it("sorts by number and keeps the date a problem already had", () => {
    const root = repo(
      ["11-container-with-most-water", "3-longest-substring"],
      entry(11, "2026-12-05"),
    );
    const text = renderIndex(root, { today: "2026-12-06" });
    expect(text.indexOf('from "./3-longest-substring/facts.json"')).toBeLessThan(
      text.indexOf('from "./11-container-with-most-water/facts.json"'),
    );
    expect(text).toContain('verified: "2026-12-06"');
    expect(text).toContain('verified: "2026-12-05"');
  });

  it("ignores a folder with no spec or no facts", () => {
    const root = repo(["11-container-with-most-water"]);
    mkdirSync(path.join(root, "src", "problems", "12-half-there"));
    writeFileSync(path.join(root, "src", "problems", "12-half-there", "facts.json"), "{}\n");
    expect(renderIndex(root, { today: "2026-12-06" })).not.toContain("12-half-there");
  });
});

describe("landing a problem", () => {
  it("writes the folder, records the goldens, checks again, then lists it", () => {
    const root = repo([], "");
    const calls: boolean[] = [];
    const landed = landProblem({
      root,
      number: 11,
      slug: "container-with-most-water",
      bundle,
      facts,
      covered: passing,
      today: "2026-12-06",
      check: (_dir, options) => {
        calls.push(options.record);
        return passing;
      },
    });
    expect(calls).toEqual([true, false]);
    expect(
      readdirSync(path.join(root, "src", "problems", "11-container-with-most-water")).sort(),
    ).toEqual(["facts.json", "spec.json"]);
    expect(readFileSync(path.join(root, INDEX_FILE), "utf8")).toContain(
      "./11-container-with-most-water/spec.json",
    );
    expect(landed.goldens).toEqual(goldenNames("container-with-most-water-11", bundle));
    expect(landed.registered).toBe(false);
    expect(landed.skipped).toEqual([]);
  });

  it("refuses a skipped check unless the owner accepts that check by name", () => {
    const root = repo();
    const land = () =>
      landProblem({
        root,
        number: 11,
        slug: "container-with-most-water",
        bundle,
        facts,
        covered: coveredAll,
        today: "2026-12-06",
        check: () => withSkip("B3"),
      });
    expect(land).toThrow(/B3 \(skipped \(unaccounted-constraints\)/);
    expect(land).toThrow(/--accept-skips B3/);
    expect(existsSync(path.join(root, "src", "problems", "11-container-with-most-water"))).toBe(
      false,
    );
    expect(existsSync(path.join(root, INDEX_FILE))).toBe(false);
  });

  it("lands it when the skip is accepted, and records what was skipped", () => {
    const root = repo();
    const landed = landProblem({
      root,
      number: 11,
      slug: "container-with-most-water",
      bundle,
      facts,
      covered: coveredAll,
      today: "2026-12-06",
      acceptSkips: ["B3"],
      check: () => withSkip("B3"),
    });
    expect(landed.skipped).toEqual(["B3"]);
    expect(existsSync(path.join(root, INDEX_FILE))).toBe(true);
  });

  it("names every check by outcome, so a skip is never read as a pass", () => {
    expect(checkOutcomes(withSkip("B3")).map((check) => check.id + ":" + check.outcome)).toEqual([
      "B11:pass",
      "B3:skipped",
    ]);
    expect(checkOutcomes(failing("no golden files")).map((c) => c.id + ":" + c.outcome)).toEqual([
      "B11:fail",
    ]);
  });

  it("writes the generated block when the run has one, and leaves it out otherwise", () => {
    const withRecord = repo();
    landProblem({
      root: withRecord,
      number: 11,
      slug: "container-with-most-water",
      bundle,
      facts,
      covered: passing,
      today: "2026-12-06",
      generated: { runId: "", calls: [{ provider: "p", model: "m", attempt: 1 }] },
      check: () => passing,
    });
    const spec = JSON.parse(
      readFileSync(
        path.join(withRecord, "src", "problems", "11-container-with-most-water", "spec.json"),
        "utf8",
      ),
    );
    expect(spec.generated.calls).toEqual([{ provider: "p", model: "m", attempt: 1 }]);
    // The counts come from the pass that verified the problem, not from the caller.
    expect(spec.generated.checks).toEqual({ passed: 1, skipped: 0 });

    const without = repo();
    landProblem({
      root: without,
      number: 11,
      slug: "container-with-most-water",
      bundle,
      facts,
      covered: passing,
      today: "2026-12-06",
      check: () => passing,
    });
    expect(
      JSON.parse(
        readFileSync(
          path.join(without, "src", "problems", "11-container-with-most-water", "spec.json"),
          "utf8",
        ),
      ).generated,
    ).toBeUndefined();
  });

  it("keeps LeetCode's words beside the problem, so the seed step can fill the row", () => {
    const root = repo();
    landProblem({
      root,
      number: 11,
      slug: "container-with-most-water",
      bundle,
      facts,
      covered: passing,
      today: "2026-12-06",
      text: {
        number: 11,
        slug: "container-with-most-water",
        difficulty: "medium",
        statement: ["You are given an integer array height."],
        explanations: ["The max area is 49."],
        constraints: ["2 <= height.length <= 105"],
        source: "https://leetcode.com/problems/container-with-most-water/",
        fetchedAt: "2026-12-06T00:00:00.000Z",
      },
      check: () => passing,
    });
    const written = JSON.parse(
      readFileSync(
        path.join(root, "src", "problems", "11-container-with-most-water", "content.json"),
        "utf8",
      ),
    );
    expect(written.statement).toEqual(["You are given an integer array height."]);
    expect(written.difficulty).toBe("medium");
  });

  it("leaves no content.json when LeetCode gave no words", () => {
    const root = repo();
    landProblem({
      root,
      number: 11,
      slug: "container-with-most-water",
      bundle,
      facts,
      covered: passing,
      today: "2026-12-06",
      check: () => passing,
    });
    expect(
      readdirSync(path.join(root, "src", "problems", "11-container-with-most-water")).sort(),
    ).toEqual(["facts.json", "spec.json"]);
  });

  it("leaves nothing behind when the goldens cannot be recorded", () => {
    const root = repo();
    expect(() =>
      landProblem({
        root,
        number: 11,
        slug: "container-with-most-water",
        bundle,
        facts,
        covered: passing,
        today: "2026-12-06",
        check: () => failing("no golden files"),
      }),
    ).toThrow(/could not be recorded: B11 goldens: no golden files/);
    expect(existsSync(path.join(root, "src", "problems", "11-container-with-most-water"))).toBe(
      false,
    );
    expect(existsSync(path.join(root, INDEX_FILE))).toBe(false);
  });

  it("refuses a pattern that does not exist before it writes anything", () => {
    const root = repo();
    expect(() =>
      landProblem({
        root,
        number: 11,
        slug: "container-with-most-water",
        bundle,
        facts,
        pattern: "Astrology",
        covered: passing,
        today: "2026-12-06",
        check: () => passing,
      }),
    ).toThrow(/no pattern named "Astrology"/);
    expect(existsSync(path.join(root, "src", "problems", "11-container-with-most-water"))).toBe(
      false,
    );
  });

  it("refuses a folder that is already there", () => {
    const root = repo(["11-container-with-most-water"]);
    expect(() =>
      landProblem({
        root,
        number: 11,
        slug: "container-with-most-water",
        bundle,
        facts,
        covered: passing,
        today: "2026-12-06",
        check: () => passing,
      }),
    ).toThrow(/already there/);
  });
});

describe("the pattern list", () => {
  const text =
    'export const PATTERNS: Pattern[] = [\n  {\n    name: "Two Pointers",\n    problems: ["a-1"],\n  },\n];\n';

  it("adds the id to the named pattern", () =>
    expect(withIdInPattern(text, { id: "b-2", pattern: "Two Pointers" })).toContain(
      'problems: ["a-1", "b-2"]',
    ));

  it("fills an empty list without a leading comma", () =>
    expect(
      withIdInPattern('name: "Design", problems: []', { id: "b-2", pattern: "Design" }),
    ).toContain('problems: ["b-2"]'));

  it("names a pattern that is not there", () =>
    expect(() => withIdInPattern(text, { id: "b-2", pattern: "Astrology" })).toThrow(
      /no pattern named "Astrology"/,
    ));
});
