/**
 * The README's problem list, built from the registry and the pattern map.
 *
 * Written as text so the README can be compared to it on every test run: if a
 * problem is added, removed or renamed, the test fails and says how to rewrite the
 * block, rather than letting the front page describe a repo that no longer exists.
 */
import type { DemoSpec } from "../lib/demo";
import { BEFORE_THE_PATTERNS, PATTERNS } from "./patterns";

export const README_START = "<!-- problems:start -->";
export const README_END = "<!-- problems:end -->";

/** "125 · Valid Palindrome" -> "125 Valid Palindrome", for a list line. */
function plainLabel(label: string): string {
  return label.replace("·", "").replace(/\s+/g, " ").trim();
}

/**
 * The problems a visitor can reach: one per LeetCode number, the first in registry
 * order. A problem written as data beside a legacy folder for the same number is
 * dark (it has no row of its own, see scripts/seed/rows.ts), so the README does not
 * count it or list it until it takes the legacy one's place.
 */
export function reachable(problems: DemoSpec[]): DemoSpec[] {
  const taken = new Set<number>();
  return problems.filter((problem) => {
    const number = Number(problem.label.split("·")[0]?.trim());
    if (!Number.isFinite(number)) return true;
    if (taken.has(number)) return false;
    taken.add(number);
    return true;
  });
}

function names(ids: string[], byId: Map<string, DemoSpec>, dark: Set<string>): string {
  // A pattern can be named before its first problem is registered.
  if (ids.length === 0) return "nothing yet";
  return ids
    .filter((id) => !dark.has(id))
    .map((id) => {
      const spec = byId.get(id);
      return spec ? plainLabel(spec.label) : id + " (missing)";
    })
    .join(", ");
}

/** The whole block, markers included. */
export function readmeBlock(all: DemoSpec[]): string {
  const problems = reachable(all);
  const shown = new Set(problems.map((problem) => problem.id));
  const dark = new Set(all.filter((problem) => !shown.has(problem.id)).map((p) => p.id));
  const byId = new Map(problems.map((problem) => [problem.id, problem]));
  const approaches = problems.reduce((total, problem) => total + problem.approaches.length, 0);
  const rows = PATTERNS.map(
    (pattern, index) =>
      "- **" + String(index + 1) + ". " + pattern.name + "** - " + names(pattern.problems, byId, dark),
  );
  rows.push("- **Before the patterns** - " + names(BEFORE_THE_PATTERNS, byId, dark));

  return [
    README_START,
    "",
    "**" +
      String(problems.length) +
      " problems, " +
      String(approaches) +
      " approaches, " +
      String(PATTERNS.length) +
      " patterns.** Built from the registry by `src/demos/readme-block.ts`; rewrite it with `UPDATE_README=1 npx vitest run src/demos/readme.test.ts`.",
    "",
    ...rows,
    "",
    README_END,
  ].join("\n");
}

/** Every id the block mentions, so a test can prove the lists cover the registry. */
export function listedIds(): string[] {
  return PATTERNS.flatMap((pattern) => pattern.problems).concat(BEFORE_THE_PATTERNS);
}
