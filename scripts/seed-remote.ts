#!/usr/bin/env tsx
/**
 * Write a problem's row to the live database, with LeetCode's own words in it.
 *
 * The pages read Supabase, not the repo, so a problem the gates have accepted is
 * invisible on the site until its row exists. The background job runs this right
 * after the gates pass and before it pushes, so the deploy that follows already
 * has the row and the home page lists the problem.
 *
 *   npm run seed:remote -- --number 70        write one problem
 *   npm run seed:remote -- --backfill         fill in rows that are missing text
 *
 * The statement, constraints and difficulty come from `content.json` in the
 * problem's folder, which the generator writes from LeetCode after the gates
 * pass. A row without one is still written; it just keeps those fields empty,
 * exactly as before.
 *
 * Idempotent by LeetCode number: a row that is already there is left alone, and
 * so is a tag link. It talks to PostgREST with the service-role key from
 * SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, and never prints either.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { fetchLeetCodeText, writeContentJson } from "../scripts/generate/leetcode";
import { namesFor } from "../scripts/generate/scaffold";
import { contentOf, problemRows, tagSlug, type SeedRow } from "./seed/rows";

interface Reply {
  status: number;
  body: string;
}

async function call(
  url: string,
  key: string,
  path: string,
  init: { method?: string; body?: unknown; prefer?: string } = {},
): Promise<Reply> {
  const response = await fetch(url.replace(/\/+$/, "") + "/rest/v1/" + path, {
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
  if (response.status >= 300) {
    throw new Error(
      path.split("?")[0] + " answered HTTP " + String(response.status) + ": " + body.slice(0, 300),
    );
  }
  return { status: response.status, body };
}

function flag(name: string): string | undefined {
  const at = process.argv.indexOf("--" + name);
  return at >= 0 ? process.argv[at + 1] : undefined;
}

interface Row {
  id: string;
  slug: string;
  title: string;
  leetcode_number: number;
  difficulty: string | null;
  content: { statement?: string[]; constraints?: string[]; examples?: unknown[] } | null;
}

/** Write `content.json` beside the demo when the folder is there to hold it. */
function rememberText(
  root: string,
  number: number,
  title: string,
  text: Parameters<typeof writeContentJson>[1],
) {
  const folder = namesFor(number, title).folder;
  const dir = path.join(root, "src", "demos", folder);
  if (!existsSync(dir)) return false;
  writeContentJson(dir, text);
  return true;
}

async function backfill(url: string, key: string) {
  const root = process.cwd();
  const { rows } = problemRows();
  const byNumber = new Map(rows.map((row) => [row.number, row]));
  const listed = JSON.parse(
    (
      await call(
        url,
        key,
        "problems?select=id,slug,title,leetcode_number,difficulty,content&order=leetcode_number.asc",
      )
    ).body || "[]",
  ) as Row[];

  let updated = 0;
  let empty = 0;
  const only = flag("only");
  for (const problem of listed) {
    if (only !== undefined && String(problem.leetcode_number) !== only) continue;
    const content = problem.content ?? {};
    const statement = Array.isArray(content.statement) ? content.statement : [];
    const constraints = Array.isArray(content.constraints) ? content.constraints : [];
    const needsDifficulty = !problem.difficulty;
    const needsStatement = statement.length === 0;
    const needsConstraints = constraints.length === 0;
    if (!needsDifficulty && !needsStatement && !needsConstraints) continue;

    const row: SeedRow | undefined = byNumber.get(problem.leetcode_number);
    let nextDifficulty = problem.difficulty;
    let nextStatement = statement;
    let nextConstraints = constraints;
    let where = "";

    if (row && row.statement.length > 0) {
      nextDifficulty = nextDifficulty ?? row.difficulty;
      if (needsStatement) nextStatement = row.statement;
      if (needsConstraints) nextConstraints = row.constraints;
      where = row.contentFile ?? "content.json";
    } else {
      const text = await fetchLeetCodeText(problem.slug);
      if (text) {
        nextDifficulty = nextDifficulty ?? text.difficulty;
        if (needsStatement) nextStatement = text.statement;
        if (needsConstraints) nextConstraints = text.constraints;
        where = rememberText(root, problem.leetcode_number, problem.title, text)
          ? "content.json (written)"
          : "leetcode.com (no folder to keep it in)";
      }
    }

    if (!nextDifficulty && nextStatement.length === 0 && nextConstraints.length === 0) {
      console.log("no text for " + problem.slug + ", left alone");
      empty += 1;
      continue;
    }

    await call(url, key, "problems?id=eq." + problem.id, {
      method: "PATCH",
      prefer: "return=minimal",
      body: {
        difficulty: nextDifficulty ?? null,
        content: { ...content, statement: nextStatement, constraints: nextConstraints },
      },
    });
    updated += 1;
    console.log(
      "filled " +
        problem.slug +
        ": " +
        (nextDifficulty ?? "no difficulty") +
        ", " +
        String(nextStatement.length) +
        " statement paragraphs, " +
        String(nextConstraints.length) +
        " constraints, from " +
        where,
    );
  }
  console.log("backfill: " + String(updated) + " rows updated, " + String(empty) + " left empty");
}

async function main() {
  const url = process.env.SUPABASE_URL ?? "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (url === "" || key === "") {
    console.error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set");
    process.exit(2);
  }
  if (process.argv.includes("--backfill")) {
    await backfill(url, key);
    return;
  }
  const number = Number(flag("number"));
  if (!Number.isInteger(number) || number < 1) {
    console.error("usage: npm run seed:remote -- --number 70 [--backfill]");
    process.exit(2);
  }
  const { rows } = problemRows();
  const row: SeedRow | undefined = rows.find((candidate) => candidate.number === number);
  if (row === undefined) {
    console.error(
      "no problem " + String(number) + " in the registry; the folder or its provenance is missing",
    );
    process.exit(1);
  }

  const existing = await call(
    url,
    key,
    "problems?leetcode_number=eq." + String(number) + "&select=id",
  );
  const found = (JSON.parse(existing.body || "[]") as { id: string }[])[0];
  if (found) {
    console.log("problem " + String(number) + " (" + row.slug + ") is already in the database");
  } else {
    await call(url, key, "problems", {
      method: "POST",
      prefer: "return=minimal",
      body: [
        {
          leetcode_number: row.number,
          slug: row.slug,
          title: row.title,
          difficulty: row.difficulty,
          content: contentOf(row),
          editorial: null,
          leetcode_url: row.url,
          published: true,
        },
      ],
    });
    console.log(
      "wrote problem " +
        String(number) +
        " (" +
        row.slug +
        "): " +
        (row.difficulty ?? "no difficulty") +
        ", " +
        String(row.statement.length) +
        " statement paragraphs, " +
        String(row.constraints.length) +
        " constraints" +
        (row.contentFile ? " from " + row.contentFile : " (no content.json)"),
    );
  }

  if (row.pattern === null) {
    console.log("no pattern for " + row.slug + ", so no tag link");
    return;
  }
  const tagName = row.pattern;
  const tagSlugName = tagSlug(tagName);
  const tagReply = await call(
    url,
    key,
    "tags?slug=eq." + encodeURIComponent(tagSlugName) + "&select=id,name",
  );
  let tag = (JSON.parse(tagReply.body || "[]") as { id: string; name: string }[])[0];
  if (!tag) {
    await call(url, key, "tags", {
      method: "POST",
      prefer: "return=minimal",
      body: [{ slug: tagSlugName, name: tagName }],
    });
    const again = await call(
      url,
      key,
      "tags?slug=eq." + encodeURIComponent(tagSlugName) + "&select=id,name",
    );
    tag = (JSON.parse(again.body || "[]") as { id: string; name: string }[])[0];
    console.log("wrote tag " + tagName);
  }
  if (!tag) throw new Error("the tag " + tagName + " could not be read back");

  const problem =
    found ??
    (
      JSON.parse(
        (await call(url, key, "problems?leetcode_number=eq." + String(number) + "&select=id"))
          .body || "[]",
      ) as { id: string }[]
    )[0];
  if (!problem) throw new Error("the problem " + row.slug + " could not be read back");

  const link = await call(
    url,
    key,
    "problem_tags?problem_id=eq." + problem.id + "&tag_id=eq." + tag.id + "&select=problem_id",
  );
  if ((JSON.parse(link.body || "[]") as unknown[]).length > 0) {
    console.log("problem " + row.slug + " is already tagged " + tagName);
    return;
  }
  await call(url, key, "problem_tags", {
    method: "POST",
    prefer: "return=minimal",
    body: [{ problem_id: problem.id, tag_id: tag.id }],
  });
  console.log("tagged " + row.slug + " as " + tagName);
}

void main().catch((error: unknown) => {
  console.error(String((error as Error).message ?? error));
  process.exit(1);
});
