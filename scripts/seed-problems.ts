#!/usr/bin/env tsx
/**
 * Write the SQL that seeds every problem the project already has.
 *
 * The source is the registry itself: `src/demos/index.ts` for the problems and
 * `src/demos/patterns.ts` for the pattern each one teaches. Nothing is invented
 * here. A demo carries its number and title (in its label), its LeetCode link
 * (in its provenance), and its worked examples; it does not carry the statement
 * text, the constraints, the difficulty or an editorial, so those stay empty and
 * the page says so rather than showing a guess.
 *
 *   npm run seed:sql > supabase/migrations/<date>_seed_demos.sql
 */
import { PROBLEMS } from "../src/demos/index";
import { PATTERNS } from "../src/demos/patterns";

function quote(value: string): string {
  return "'" + value.replace(/'/g, "''") + "'";
}

function slugFromUrl(url: string | undefined): string | null {
  const match = url ? /leetcode\.com\/problems\/([^/]+)\//.exec(url) : null;
  return match ? match[1] : null;
}

/** "2, 7, 11, 15" plus a field name becomes "numbers = 2, 7, 11, 15". */
function renderInput(input: Record<string, unknown>): string {
  return Object.entries(input)
    .map(([key, value]) => key + " = " + String(value))
    .join(", ");
}

const patternOf = new Map<string, string>();
for (const pattern of PATTERNS) {
  for (const id of pattern.problems) patternOf.set(id, pattern.name);
}

interface Row {
  number: number;
  slug: string;
  title: string;
  url: string;
  examples: { input: string; output: string }[];
  pattern: string | null;
}

const rows: Row[] = [];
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

const tagNames = [...new Set(rows.map((row) => row.pattern).filter((name): name is string => Boolean(name)))];

const lines: string[] = [];
lines.push("-- Every problem the project already has, seeded from its own registry.");
lines.push("-- Idempotent: a row that exists (same LeetCode number) is left alone.");
lines.push("");
lines.push("insert into public.problems (leetcode_number, slug, title, difficulty, content, editorial, leetcode_url, published)");
lines.push("values");
lines.push(
  rows
    .map((row) => {
      const content = JSON.stringify({ statement: [], examples: row.examples, constraints: [] });
      return (
        "  (" +
        String(row.number) +
        ", " +
        quote(row.slug) +
        ", " +
        quote(row.title) +
        ", null, " +
        quote(content) +
        "::jsonb, null, " +
        quote(row.url) +
        ", true)"
      );
    })
    .join(",\n"),
);
lines.push("on conflict (leetcode_number) do nothing;");
lines.push("");
lines.push("insert into public.tags (slug, name)");
lines.push("values");
lines.push(
  tagNames
    .map((name) => "  (" + quote(name.toLowerCase().replace(/[^a-z0-9]+/g, "-")) + ", " + quote(name) + ")")
    .join(",\n"),
);
lines.push("on conflict (slug) do nothing;");
lines.push("");


// The pattern lives in the seed, not in the content column: pair them explicitly.
const pairs = rows
  .filter((row) => row.pattern)
  .map(
    (row) =>
      "  (" + quote(row.slug) + ", " + quote(row.pattern as string) + ")",
  );
lines.push("");
lines.push("insert into public.problem_tags (problem_id, tag_id)");
lines.push("select p.id, t.id");
lines.push("from (values");
lines.push(pairs.join(",\n"));
lines.push(") as pair(slug, tag_name)");
lines.push("join public.problems p on p.slug = pair.slug");
lines.push("join public.tags t on t.name = pair.tag_name");
lines.push("on conflict do nothing;");

process.stdout.write(lines.join("\n") + "\n");
process.stderr.write(
  "problems: " + String(rows.length) + ", tags: " + String(tagNames.length) + "\n" +
    (skipped.length > 0 ? "skipped: " + skipped.join("; ") + "\n" : ""),
);
