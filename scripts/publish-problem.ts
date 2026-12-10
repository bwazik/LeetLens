#!/usr/bin/env tsx
/**
 * publish-problem.ts - gate a scratch demo folder and publish it to Supabase.
 *
 * Demo folders no longer live in the repo. An author (person or coding agent)
 * writes one in a scratch folder (`.authoring/<folder>/`, gitignored — see
 * docs/ai/adding-a-problem.md), then:
 *
 *   npm run publish -- --folder .authoring/twoSum1 --pattern "Two Pointers"
 *
 * Flow: the isolated gate child (`gate-folder.ts`, empty environment) runs
 * every gate with `--record`; on a pass this script builds the seed payload
 * (stored example plans + bundled demo module) and upserts the problem row,
 * approaches, traces and pattern tag, then regenerates the README problem
 * list from the database. The scratch folder itself is never committed —
 * delete it when the publish has landed. `--skip-seed` stops after the gates
 * and the payload summary, writing nothing.
 *
 * Env: SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { DemoSpec } from "../src/lib/demo";
import { fetchLeetCodeText, writeContentJson } from "./generate/leetcode";
import { approachRowsForDemo, type ApproachSeedRow } from "./seed/approach-rows";
import { BEFORE_THE_PATTERNS, PATTERNS } from "./seed/patterns";

interface Reply {
  status: number;
  body: string;
}

async function call(
  url: string,
  key: string,
  pathOfUrl: string,
  init: { method?: string; body?: unknown; prefer?: string } = {},
): Promise<Reply> {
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

function flagValue(name: string): string | undefined {
  const at = process.argv.indexOf("--" + name);
  return at >= 0 ? process.argv[at + 1] : undefined;
}

function slugFromUrl(url: string | undefined): string | null {
  const match = url ? /leetcode\.com\/problems\/([^/]+)\//.exec(url) : null;
  return match?.[1] ?? null;
}

function labelParts(demo: DemoSpec): { number: number; title: string } {
  const [rawNumber, rawTitle] = demo.label.split("·").map((part) => part.trim());
  const number = Number(rawNumber);
  if (!Number.isFinite(number)) throw new Error("demo label has no problem number: " + demo.label);
  return { number, title: rawTitle ?? demo.label };
}

function renderInput(input: Record<string, unknown>): string {
  return Object.entries(input)
    .map(([key, value]) => key + " = " + String(value))
    .join(", ");
}

interface FolderContent {
  difficulty?: string | null;
  statement?: string[];
  constraints?: string[];
}

function runGates(folderArg: string): void {
  const tsxCli = path.join(process.cwd(), "node_modules", "tsx", "dist", "cli.mjs");
  const gateScript = path.join(process.cwd(), "scripts", "gate-folder.ts");
  const run = spawnSync(process.execPath, [tsxCli, gateScript, folderArg, "--record"], {
    cwd: process.cwd(),
    encoding: "utf8",
    timeout: 600_000,
    env: {
      PATH: process.env.PATH ?? "",
      SystemRoot: process.env.SystemRoot ?? "",
      NODE_ENV: process.env.NODE_ENV ?? "test",
    },
  });
  const lines = String(run.stdout || "")
    .split("\n")
    .filter((line) => line.trim() !== "");
  const last = lines[lines.length - 1] ?? "";
  let verdict: { ok: boolean; gates: { gate: string; ok: boolean; message: string }[] };
  try {
    verdict = JSON.parse(last) as typeof verdict;
  } catch {
    console.error("gate child produced no verdict. stdout tail:\n" + lines.slice(-5).join("\n"));
    console.error(String(run.stderr || "").slice(0, 2000));
    process.exit(1);
  }
  for (const gate of verdict.gates) {
    console.log(
      (gate.ok ? "pass" : "FAIL") + "  " + gate.gate + (gate.message ? "  " + gate.message : ""),
    );
  }
  if (!verdict.ok) {
    console.error("gates failed - nothing was published. Fix the folder and run again.");
    process.exit(1);
  }
}

async function publishRows(url: string, key: string, problemId: string, rows: ApproachSeedRow[]) {
  for (const row of rows) {
    await call(url, key, "approaches?on_conflict=problem_id,slug", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: [
        {
          problem_id: problemId,
          slug: row.approachSlug,
          name: row.name,
          idea: row.idea,
          source: row.source,
          source_language: "typescript",
          position: row.position,
        },
      ],
    });
    const found = await call(
      url,
      key,
      "approaches?problem_id=eq." +
        problemId +
        "&slug=eq." +
        encodeURIComponent(row.approachSlug) +
        "&select=id",
    );
    const approach = (JSON.parse(found.body || "[]") as { id: string }[])[0];
    if (!approach) throw new Error("approach " + row.approachSlug + " could not be read back");
    await call(url, key, "traces?on_conflict=approach_id", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: [
        {
          approach_id: approach.id,
          schema_version: 1,
          plan: row.plan,
          op_log: [],
          beat_count: row.beatCount,
          byte_size: row.byteSize,
          source_hash: row.sourceHash,
        },
      ],
    });
    console.log(
      "wrote approach " + row.approachSlug + ": " + String(row.plan.cases.length) + " case(s)",
    );
  }
}

async function refreshReadme(url: string, key: string) {
  const rowsReply = await call(
    url,
    key,
    "problems?published=eq.true&deleted_at=is.null&select=leetcode_number,title,problem_tags(tags(name))&order=leetcode_number.asc",
  );
  const problems = JSON.parse(rowsReply.body || "[]") as {
    leetcode_number: number;
    title: string;
    problem_tags: { tags: { name: string } | null }[] | null;
  }[];
  const countReply = await fetch(url.replace(/\/+$/, "") + "/rest/v1/approaches?select=slug", {
    headers: { apikey: key, Authorization: "Bearer " + key, Prefer: "count=exact" },
  });
  const totalRange = countReply.headers.get("content-range") ?? "";
  const approachCount = Number(totalRange.split("/").pop() ?? 0);

  const byPattern = new Map<string, typeof problems>();
  const before: typeof problems = [];
  for (const problem of problems) {
    const tag = (problem.problem_tags ?? [])
      .map((link) => link.tags?.name)
      .find((name) => name !== undefined && PATTERNS.some((pattern) => pattern.name === name));
    if (tag) {
      const list = byPattern.get(tag) ?? [];
      list.push(problem);
      byPattern.set(tag, list);
    } else {
      before.push(problem);
    }
  }
  const item = (p: (typeof problems)[number]) => String(p.leetcode_number) + " " + p.title;
  const lines: string[] = [
    `**${problems.length} problems, ${approachCount} approaches, ${PATTERNS.length} patterns.** Regenerated from Supabase by \`scripts/publish-problem.ts\`; the live list is the problemset on the site.`,
    "",
  ];
  PATTERNS.forEach((pattern, i) => {
    const list = byPattern.get(pattern.name) ?? [];
    if (list.length > 0)
      lines.push(`- **${i + 1}. ${pattern.name}** - ${list.map(item).join(", ")}`);
  });
  if (before.length > 0) lines.push(`- **Before the patterns** - ${before.map(item).join(", ")}`);
  lines.push("");

  const readmePath = path.join(process.cwd(), "README.md");
  const readme = readFileSync(readmePath, "utf8");
  const block = "<!-- problems:start -->\n\n" + lines.join("\n") + "<!-- problems:end -->";
  const updated = readme.replace(/<!-- problems:start -->[\s\S]*?<!-- problems:end -->/, block);
  if (updated === readme) throw new Error("README problem markers not found; block not updated");
  writeFileSync(readmePath, updated);
  console.log(
    "README problem list regenerated from the database (" + String(problems.length) + " problems)",
  );
  void BEFORE_THE_PATTERNS;
}

async function main() {
  const folderArg = flagValue("folder");
  if (!folderArg) {
    console.error(
      'usage: npm run publish -- --folder .authoring/<folder> [--pattern "Two Pointers"] [--skip-seed]',
    );
    process.exit(2);
  }
  const folderAbs = path.resolve(process.cwd(), folderArg);
  const indexPath = path.join(folderAbs, "index.ts");
  if (!existsSync(indexPath)) {
    console.error("no index.ts at " + indexPath);
    process.exit(2);
  }

  console.log("gating " + folderArg + " (isolated child, recording goldens)…");
  runGates(folderArg);

  const module_ = (await import(pathToFileURL(indexPath).href)) as { demo?: DemoSpec };
  const demo = module_.demo;
  if (!demo) throw new Error("folder must export `export const demo` from its index.ts");
  const { number, title } = labelParts(demo);
  const slug = slugFromUrl(demo.provenance.statement.url);
  if (!slug) throw new Error("provenance has no LeetCode link to derive the slug from");

  const rows = approachRowsForDemo(demo, folderAbs);
  const totalCases = rows.reduce((sum, row) => sum + row.plan.cases.length, 0);
  console.log(
    "payload: " +
      demo.id +
      " (" +
      String(number) +
      " " +
      title +
      "), " +
      String(rows.length) +
      " approach(es), " +
      String(totalCases) +
      " stored case(s)",
  );
  if (process.argv.includes("--skip-seed")) {
    console.log("--skip-seed: gates passed, nothing written.");
    return;
  }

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

  // Statement text: the folder's content.json when present, else fetch once and keep it there.
  let content: FolderContent = {};
  const contentPath = path.join(folderAbs, "content.json");
  if (existsSync(contentPath)) {
    content = JSON.parse(readFileSync(contentPath, "utf8")) as FolderContent;
  } else {
    const fetched = await fetchLeetCodeText(slug);
    if (fetched) {
      writeContentJson(folderAbs, fetched);
      content = fetched;
      console.log("wrote content.json from LeetCode");
    }
  }

  const foundReply = await call(
    url,
    key,
    "problems?leetcode_number=eq." + String(number) + "&select=id",
  );
  const existing = (JSON.parse(foundReply.body || "[]") as { id: string }[])[0];
  const problemBody = {
    leetcode_number: number,
    slug,
    title,
    difficulty: content.difficulty ?? null,
    content: {
      statement: content.statement ?? [],
      examples: demo.examples.map((example) => ({
        input: renderInput(example.input as Record<string, unknown>),
        output: example.result,
      })),
      constraints: content.constraints ?? [],
    },
    leetcode_url: demo.provenance.statement.url,
    published: true,
  };
  let problemId = existing?.id;
  if (existing) {
    await call(url, key, "problems?id=eq." + existing.id, {
      method: "PATCH",
      prefer: "return=minimal",
      body: problemBody,
    });
    console.log("updated problem " + String(number) + " (" + slug + ")");
  } else {
    await call(url, key, "problems", {
      method: "POST",
      prefer: "return=minimal",
      body: [problemBody],
    });
    const created = await call(
      url,
      key,
      "problems?leetcode_number=eq." + String(number) + "&select=id",
    );
    problemId = (JSON.parse(created.body || "[]") as { id: string }[])[0]?.id;
    console.log("wrote problem " + String(number) + " (" + slug + ")");
  }
  if (!problemId) throw new Error("problem could not be read back");

  await publishRows(url, key, problemId, rows);

  const patternName =
    flagValue("pattern") ??
    PATTERNS.find((pattern) => pattern.problems.includes(demo.id))?.name ??
    null;
  if (patternName) {
    const tagSlug = patternName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const tagReply = await call(
      url,
      key,
      "tags?slug=eq." + encodeURIComponent(tagSlug) + "&select=id,name",
    );
    let tag = (JSON.parse(tagReply.body || "[]") as { id: string; name: string }[])[0];
    if (!tag) {
      await call(url, key, "tags", {
        method: "POST",
        prefer: "return=minimal",
        body: [{ slug: tagSlug, name: patternName }],
      });
      const again = await call(
        url,
        key,
        "tags?slug=eq." + encodeURIComponent(tagSlug) + "&select=id,name",
      );
      tag = (JSON.parse(again.body || "[]") as { id: string; name: string }[])[0];
      console.log("wrote tag " + patternName);
    }
    if (tag) {
      await call(url, key, "problem_tags?on_conflict=problem_id,tag_id", {
        method: "POST",
        prefer: "resolution=ignore-duplicates,return=minimal",
        body: [{ problem_id: problemId, tag_id: tag.id }],
      });
      console.log("tagged " + slug + " as " + patternName);
    }
  }

  await refreshReadme(url, key);
  console.log(
    "published " +
      slug +
      ". The scratch folder is not committed - delete it when ready: " +
      folderArg,
  );
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
