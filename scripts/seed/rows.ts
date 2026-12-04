/**
 * The problem rows the registry implies, in one place.
 *
 * `seed-problems.ts` turns these into a migration for every problem the project
 * has; `seed-remote.ts` writes one of them to the live database after the gates
 * have accepted a generated problem. Both read the same rows, so a generated
 * problem cannot arrive on the site with a different shape than a seeded one.
 *
 * Nothing is invented here. A demo carries its number and title (in its label),
 * its LeetCode link (in its provenance), and its worked examples; it does not
 * carry the statement text, the constraints, the difficulty or an editorial, so
 * those stay empty and the page says so rather than showing a guess.
 */
import { PROBLEMS } from "../../src/demos/index";
import { PATTERNS } from "../../src/demos/patterns";

export interface SeedRow {
  number: number;
  slug: string;
  title: string;
  url: string;
  examples: { input: string; output: string }[];
  pattern: string | null;
}

/** "2, 7, 11, 15" plus a field name becomes "numbers = 2, 7, 11, 15". */
export function renderInput(input: Record<string, unknown>): string {
  return Object.entries(input)
    .map(([key, value]) => key + " = " + String(value))
    .join(", ");
}

/** The LeetCode slug in a demo's provenance link, or null when it has none. */
export function slugFromUrl(url: string | undefined): string | null {
  const match = url ? /leetcode\.com\/problems\/([^/]+)\//.exec(url) : null;
  return match ? match[1] : null;
}

/** The tag slug the seed uses for a pattern name. */
export function tagSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export interface SeedRows {
  rows: SeedRow[];
  /** Demos that could not become a row, with the reason. */
  skipped: string[];
}

export function problemRows(): SeedRows {
  const patternOf = new Map<string, string>();
  for (const pattern of PATTERNS) {
    for (const id of pattern.problems) patternOf.set(id, pattern.name);
  }

  const rows: SeedRow[] = [];
  const skipped: string[] = [];
  for (const demo of PROBLEMS) {
    const label = demo.label;
    const [rawNumber, rawTitle] = label.split("·").map((part) => part.trim());
    const number = Number(rawNumber);
    const title = rawTitle ?? label;
    const url = demo.provenance?.statement?.url ?? "";
    const slug = slugFromUrl(url);
    if (!Number.isFinite(number) || !slug) {
      skipped.push(demo.id + " (no number or no LeetCode link in its provenance)");
      continue;
    }
    rows.push({
      number,
      slug,
      title,
      url,
      examples: demo.examples.map((example) => ({
        input: renderInput(example.input as Record<string, unknown>),
        output: example.result,
      })),
      pattern: patternOf.get(demo.id) ?? null,
    });
  }
  return { rows, skipped };
}

/** The content column for a row: our examples, and no invented statement. */
export function contentOf(row: SeedRow): Record<string, unknown> {
  return { statement: [], examples: row.examples, constraints: [] };
}
