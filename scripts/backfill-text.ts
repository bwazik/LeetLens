#!/usr/bin/env tsx
/**
 * backfill-text.ts - fill empty statement fields on live problem rows.
 *
 * The database-driven successor to `seed-remote --backfill` (which derived
 * its rows from the repo registry that no longer exists): list published
 * problems, fetch LeetCode's own text for any row missing a statement,
 * constraints or difficulty, and patch the row. Never creates or deletes a
 * row, and only fills fields that are empty.
 *
 *   npm run backfill            # every such row
 *   npm run backfill -- --only 70
 *
 * Env: SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY.
 */
import { fetchLeetCodeText } from "./generate/leetcode";

interface Row {
  id: string;
  slug: string;
  difficulty: string | null;
  content: { statement?: unknown; constraints?: unknown } | null;
}

async function call(
  url: string,
  key: string,
  pathOfUrl: string,
  init: { method?: string; body?: unknown; prefer?: string } = {},
): Promise<{ status: number; body: string }> {
  const response = await fetch(url.replace(/\/+$/, "") + "/rest/v1/" + pathOfUrl, {
    method: init.method ?? "GET",
    headers: {
      apikey: key,
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
      ...(init.prefer ? { Prefer: init.prefer } : {}),
    },
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  const body = await response.text();
  if (!response.ok && response.status >= 300) {
    throw new Error(
      pathOfUrl.split("?")[0] +
        " answered HTTP " +
        String(response.status) +
        ": " +
        body.slice(0, 300),
    );
  }
  return { status: response.status, body };
}

async function main() {
  const url = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(
    /\/+$/,
    "",
  );
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (url === "" || key === "") {
    console.error(
      "SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY must be set",
    );
    process.exit(2);
  }
  const onlyAt = process.argv.indexOf("--only");
  const only = onlyAt >= 0 ? process.argv[onlyAt + 1] : undefined;

  const listed = JSON.parse(
    (await call(url, key, "problems?select=id,slug,difficulty,content&order=leetcode_number.asc"))
      .body || "[]",
  ) as (Row & { leetcode_number: number })[];

  let updated = 0;
  let empty = 0;
  for (const problem of listed) {
    if (only !== undefined && String(problem.leetcode_number) !== only) continue;
    const content = problem.content ?? {};
    const statement = Array.isArray(content.statement) ? content.statement : [];
    const constraints = Array.isArray(content.constraints) ? content.constraints : [];
    const needsDifficulty = !problem.difficulty;
    const needsStatement = statement.length === 0;
    const needsConstraints = constraints.length === 0;
    if (!needsDifficulty && !needsStatement && !needsConstraints) continue;

    const text = await fetchLeetCodeText(problem.slug);
    if (!text) {
      console.log("no text for " + problem.slug + ", left alone");
      empty += 1;
      continue;
    }
    await call(url, key, "problems?id=eq." + problem.id, {
      method: "PATCH",
      prefer: "return=minimal",
      body: {
        difficulty: problem.difficulty ?? text.difficulty ?? null,
        content: {
          ...content,
          statement: needsStatement ? text.statement : statement,
          constraints: needsConstraints ? text.constraints : constraints,
        },
      },
    });
    console.log("filled " + problem.slug);
    updated += 1;
  }
  console.log("backfill: " + String(updated) + " rows updated, " + String(empty) + " left empty");
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
