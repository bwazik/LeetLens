#!/usr/bin/env tsx
/**
 * Write the SQL that seeds every problem the project already has.
 *
 * The rows come from `scripts/seed/rows.ts`, which reads the registry itself:
 * `src/demos/index.ts` for the problems and `src/demos/patterns.ts` for the
 * pattern each one teaches. A generated problem is written to the live database
 * by `seed-remote.ts` from the same rows, so the two never disagree.
 *
 *   npm run seed:sql > supabase/migrations/<date>_seed_demos.sql
 */
import { contentOf, problemRows, tagSlug } from "./seed/rows";

function quote(value: string): string {
  return "'" + value.replace(/'/g, "''") + "'";
}

const { rows, skipped } = problemRows();
const tagNames = [
  ...new Set(rows.map((row) => row.pattern).filter((name): name is string => Boolean(name))),
];

const lines: string[] = [];
lines.push("-- Every problem the project already has, seeded from its own registry.");
lines.push("-- Idempotent: a row that exists (same LeetCode number) is left alone.");
lines.push("");
lines.push(
  "insert into public.problems (leetcode_number, slug, title, difficulty, content, editorial, leetcode_url, published)",
);
lines.push("values");
lines.push(
  rows
    .map(
      (row) =>
        "  (" +
        String(row.number) +
        ", " +
        quote(row.slug) +
        ", " +
        quote(row.title) +
        ", null, " +
        quote(JSON.stringify(contentOf(row))) +
        "::jsonb, null, " +
        quote(row.url) +
        ", true)",
    )
    .join(",\n"),
);
lines.push("on conflict (leetcode_number) do nothing;");
lines.push("");
lines.push("insert into public.tags (slug, name)");
lines.push("values");
lines.push(
  tagNames.map((name) => "  (" + quote(tagSlug(name)) + ", " + quote(name) + ")").join(",\n"),
);
lines.push("on conflict (slug) do nothing;");
lines.push("");

// The pattern lives in the seed, not in the content column: pair them explicitly.
const pairs = rows
  .filter((row) => row.pattern)
  .map((row) => "  (" + quote(row.slug) + ", " + quote(row.pattern as string) + ")");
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
  "problems: " +
    String(rows.length) +
    ", tags: " +
    String(tagNames.length) +
    "\n" +
    (skipped.length > 0 ? "skipped: " + skipped.join("; ") + "\n" : ""),
);
