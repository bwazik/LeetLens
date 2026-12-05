/**
 * The problem rows the registry implies, in one place.
 *
 * `seed-problems.ts` turns these into a migration for every problem the project
 * has; `seed-remote.ts` writes one of them to the live database after the gates
 * have accepted a generated problem. Both read the same rows, so a generated
 * problem cannot arrive on the site with a different shape than a seeded one.
 *
 * Nothing is invented here. A demo carries its number and title (in its label),
 * its LeetCode link (in its provenance) and its worked examples. The statement,
 * the constraints and the difficulty come from LeetCode itself: the generator
 * writes them beside the demo as `content.json` once the gates pass, and a row
 * reads that file when it exists. A demo without one keeps those fields empty
 * rather than showing a guess.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PROBLEMS } from "../../src/demos/index";
import { PATTERNS } from "../../src/demos/patterns";

export type Difficulty = "easy" | "medium" | "hard";

/** What `content.json` holds: LeetCode's own words for one problem. */
export interface FolderContent {
  number: number;
  slug: string;
  difficulty: Difficulty;
  statement: string[];
  constraints: string[];
  source: string;
  fetchedAt: string;
}

export interface SeedRow {
  number: number;
  slug: string;
  title: string;
  url: string;
  examples: { input: string; output: string }[];
  pattern: string | null;
  /** LeetCode's rating, or null when nobody fetched one. */
  difficulty: Difficulty | null;
  /** LeetCode's statement paragraphs, empty when not fetched. */
  statement: string[];
  /** LeetCode's constraints, empty when not fetched. */
  constraints: string[];
  /** The file the text came from, when it came from one. */
  contentFile: string | null;
}

/** Every `src/demos/<folder>/content.json`, keyed by problem number. */
export function loadFolderContent(
  root = process.cwd(),
): Map<number, FolderContent & { file: string }> {
  const found = new Map<number, FolderContent & { file: string }>();
  // LeetCode's words sit beside the demo that plays them. A legacy demo folder keeps
  // them in src/demos; a problem written as data keeps them in src/problems, and the
  // row builder reads either, so a spec problem's row is not written half empty.
  for (const base of [path.join(root, "src", "demos"), path.join(root, "src", "problems")]) {
    if (!existsSync(base)) continue;
    for (const entry of readdirSync(base, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const file = path.join(base, entry.name, "content.json");
      if (!existsSync(file)) continue;
      try {
        const parsed = JSON.parse(readFileSync(file, "utf8")) as FolderContent;
        if (typeof parsed.number === "number" && Array.isArray(parsed.statement)) {
          found.set(parsed.number, { ...parsed, file: path.relative(root, file) });
        }
      } catch {
        // A broken file is not worth failing a seed over; the row keeps its empty fields.
      }
    }
  }
  return found;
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
  const content = loadFolderContent();
  const patternOf = new Map<string, string>();
  for (const pattern of PATTERNS) {
    for (const id of pattern.problems) patternOf.set(id, pattern.name);
  }

  const rows: SeedRow[] = [];
  const skipped: string[] = [];
  const taken = new Set<number>();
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
    // One row per LeetCode number: a second demo for a number already seeded (a
    // problem written as data beside its legacy folder) is not a second row.
    if (taken.has(number)) {
      skipped.push(demo.id + " (problem " + String(number) + " already has a row)");
      continue;
    }
    taken.add(number);
    const fetched = content.get(number) ?? null;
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
      difficulty: fetched?.difficulty ?? null,
      statement: fetched?.statement ?? [],
      constraints: fetched?.constraints ?? [],
      contentFile: fetched ? fetched.file : null,
    });
  }
  return { rows, skipped };
}

/** The content column for a row: LeetCode's words when we have them, our examples always. */
export function contentOf(row: SeedRow): Record<string, unknown> {
  return { statement: row.statement, examples: row.examples, constraints: row.constraints };
}
