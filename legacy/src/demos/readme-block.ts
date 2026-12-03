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

function names(ids: string[], byId: Map<string, DemoSpec>): string {
  // A pattern can be named before its first problem is registered.
  if (ids.length === 0) return "nothing yet";
  return ids
    .map((id) => {
      const spec = byId.get(id);
      return spec ? plainLabel(spec.label) : id + " (missing)";
    })
    .join(", ");
}

/** The whole block, markers included. */
export function readmeBlock(problems: DemoSpec[]): string {
  const byId = new Map(problems.map((problem) => [problem.id, problem]));
  const approaches = problems.reduce((total, problem) => total + problem.approaches.length, 0);
  const rows = PATTERNS.map(
    (pattern, index) =>
      "- **" + String(index + 1) + ". " + pattern.name + "** - " + names(pattern.problems, byId),
  );
  rows.push("- **Before the patterns** - " + names(BEFORE_THE_PATTERNS, byId));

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
