import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PROBLEMS } from ".";
import { PATTERNS, BEFORE_THE_PATTERNS } from "./patterns";
import { README_START, README_END, readmeBlock, listedIds, reachable } from "./readme-block";

/**
 * The README's problem list is generated, and this is the guard that keeps it
 * true: the front page cannot describe a different repo from the one in the
 * registry. Rewrite the block on purpose, then read the diff:
 *   UPDATE_README=1 npx vitest run src/demos/readme.test.ts
 */

const README = "README.md";

describe("the pattern map", () => {
  it("lists every problem in the registry exactly once", () => {
    const ids = listedIds();
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    expect(duplicates).toEqual([]);
    expect([...ids].sort()).toEqual(PROBLEMS.map((problem) => problem.id).sort());
  });

  it("names every pattern, and lists each of its problems once", () => {
    for (const pattern of PATTERNS) {
      expect(pattern.name.trim().length, pattern.name).toBeGreaterThan(0);
      // A pattern may stand here with nothing under it yet: the generate screen
      // registers into a pattern that is already named, so the name comes first.
      expect(new Set(pattern.problems).size, pattern.name).toBe(pattern.problems.length);
    }
    const names = PATTERNS.map((pattern) => pattern.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("keeps the problems that came before the patterns in the registry", () => {
    const ids = PROBLEMS.map((problem) => problem.id);
    for (const id of BEFORE_THE_PATTERNS) expect(ids).toContain(id);
  });
});

describe("the README problem list", () => {
  const text = readFileSync(README, "utf8");
  const block = readmeBlock(PROBLEMS);

  it("carries the generated block, markers and all", () => {
    const start = text.indexOf(README_START);
    const end = text.indexOf(README_END);
    expect(start, "README is missing " + README_START).toBeGreaterThan(-1);
    expect(end, "README is missing " + README_END).toBeGreaterThan(start);
    const current = text.slice(start, end + README_END.length);
    if (process.env.UPDATE_README === "1") {
      writeFileSync(README, text.slice(0, start) + block + text.slice(end + README_END.length));
      return;
    }
    expect(current).toBe(block);
  });

  it("counts what the registry counts", () => {
    if (process.env.UPDATE_README === "1") return;
    expect(block).toContain(String(reachable(PROBLEMS).length) + " problems");
    expect(block).toContain(String(PATTERNS.length) + " patterns");
  });

  it("does not count or list a problem that has no row of its own yet", () => {
    // A problem written as data beside a legacy folder for the same number is dark:
    // it has no row of its own (see scripts/seed/rows.ts). The registry holds no such
    // pair today, so the rule is proved on a made-up twin of the first problem, and
    // checked against the registry as well whenever a pair comes back.
    const twin = { ...PROBLEMS[0], id: PROBLEMS[0].id + "-written-as-data" };
    expect(readmeBlock([...PROBLEMS, twin])).toBe(block);
    const dark = PROBLEMS.filter((p) => !reachable(PROBLEMS).includes(p));
    for (const problem of dark) {
      const line = problem.label.replace("·", "").replace(/\s+/g, " ").trim();
      const hits = block.split(line).length - 1;
      // Its legacy twin carries the same label once; the dark one adds none.
      expect(hits, problem.id).toBeLessThanOrEqual(1);
    }
  });
});
