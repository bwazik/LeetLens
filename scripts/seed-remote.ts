#!/usr/bin/env tsx
/**
 * Write one generated problem to the live database.
 *
 * The pages read Supabase, not the repo, so a problem the gates have accepted is
 * invisible on the site until its row exists. The background job runs this right
 * after the gates pass and before it pushes, so the deploy that follows already
 * has the row and the home page lists the problem.
 *
 *   npm run seed:remote -- --number 70
 *
 * Idempotent by LeetCode number: a row that is already there is left alone, and
 * so is a tag link. It talks to PostgREST with the service-role key from
 * SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, and never prints either.
 */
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

async function main() {
  const url = process.env.SUPABASE_URL ?? "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (url === "" || key === "") {
    console.error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set");
    process.exit(2);
  }
  const number = Number(flag("number"));
  if (!Number.isInteger(number) || number < 1) {
    console.error("usage: npm run seed:remote -- --number 70");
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

  const existing = await call(url, key, "problems?leetcode_number=eq." + String(number) + "&select=id");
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
          difficulty: null,
          content: contentOf(row),
          editorial: null,
          leetcode_url: row.url,
          published: true,
        },
      ],
    });
    console.log("wrote problem " + String(number) + " (" + row.slug + ")");
  }

  if (row.pattern === null) {
    console.log("no pattern for " + row.slug + ", so no tag link");
    return;
  }
  const tagName = row.pattern;
  const tagSlugName = tagSlug(tagName);
  const tagReply = await call(url, key, "tags?slug=eq." + encodeURIComponent(tagSlugName) + "&select=id,name");
  let tag = (JSON.parse(tagReply.body || "[]") as { id: string; name: string }[])[0];
  if (!tag) {
    await call(url, key, "tags", {
      method: "POST",
      prefer: "return=minimal",
      body: [{ slug: tagSlugName, name: tagName }],
    });
    const again = await call(url, key, "tags?slug=eq." + encodeURIComponent(tagSlugName) + "&select=id,name");
    tag = (JSON.parse(again.body || "[]") as { id: string; name: string }[])[0];
    console.log("wrote tag " + tagName);
  }
  if (!tag) throw new Error("the tag " + tagName + " could not be read back");

  const problem = found ?? (JSON.parse((await call(url, key, "problems?leetcode_number=eq." + String(number) + "&select=id")).body || "[]") as { id: string }[])[0];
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
