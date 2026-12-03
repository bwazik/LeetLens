import { cacheLife, cacheTag } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { problemContentSchema, type Difficulty, type Problem } from "./types";

/**
 * Every read of a problem goes through here.
 *
 * Both functions are `"use cache"`: the page is built once, and the result is
 * tagged, so a write can drop exactly the entries it changed instead of waiting
 * for a deploy. `cacheLife("days")` is the floor, not the plan: the tag is what
 * keeps it honest.
 */
export const PROBLEMS_TAG = "problems";

export function problemTag(slug: string) {
  return `problem:${slug}`;
}

/** The slugs the router is allowed to build. One row per published problem. */
export async function listProblemSlugs(): Promise<string[]> {
  "use cache";
  cacheTag(PROBLEMS_TAG);
  cacheLife("days");

  const { data, error } = await createServerClient()
    .from("problems")
    .select("slug")
    .eq("published", true)
    .is("deleted_at", null)
    .order("leetcode_number", { ascending: true });

  if (error) throw new Error(`problems: ${error.message}`);
  return (data ?? []).map((row) => row.slug as string);
}

export interface ProblemSummary {
  number: number;
  slug: string;
  title: string;
  difficulty: Difficulty | null;
  /** Percent of submissions accepted, as LeetCode reports it. */
  acceptance: number | null;
  /** Topic names, sorted. */
  tags: string[];
}

/** The published problems, in LeetCode order, without their bodies. */
export async function listProblems(): Promise<ProblemSummary[]> {
  "use cache";
  cacheTag(PROBLEMS_TAG);
  cacheLife("days");

  const { data, error } = await createServerClient()
    .from("problems")
    .select("leetcode_number, slug, title, difficulty, acceptance, problem_tags(tags(name))")
    .eq("published", true)
    .is("deleted_at", null)
    .order("leetcode_number", { ascending: true });

  if (error) throw new Error(`problems: ${error.message}`);
  return (data ?? []).map((row) => {
    const links = (row.problem_tags ?? []) as unknown as { tags: { name: string } | null }[];
    return {
      number: row.leetcode_number as number,
      slug: row.slug as string,
      title: row.title as string,
      difficulty: (row.difficulty as Difficulty | null) ?? null,
      acceptance: row.acceptance === null ? null : Number(row.acceptance),
      tags: links
        .map((link) => link.tags?.name)
        .filter((name): name is string => Boolean(name))
        .sort((a, b) => a.localeCompare(b)),
    };
  });
}

interface ProblemRow {
  leetcode_number: number;
  slug: string;
  title: string;
  difficulty: Difficulty | null;
  content: unknown;
  editorial: string | null;
  leetcode_url: string | null;
  problem_tags: { tags: { slug: string; name: string } | null }[] | null;
}

/** One problem, or null when the slug is not a published problem. */
export async function getProblem(slug: string): Promise<Problem | null> {
  "use cache";
  cacheTag(PROBLEMS_TAG, problemTag(slug));
  cacheLife("days");

  const { data, error } = await createServerClient()
    .from("problems")
    .select(
      "leetcode_number, slug, title, difficulty, content, editorial, leetcode_url, problem_tags(tags(slug, name))",
    )
    .eq("slug", slug)
    .eq("published", true)
    .is("deleted_at", null)
    .maybeSingle<ProblemRow>();

  if (error) throw new Error(`problem ${slug}: ${error.message}`);
  if (!data) return null;

  return {
    number: data.leetcode_number,
    slug: data.slug,
    title: data.title,
    difficulty: data.difficulty ?? null,
    tags: (data.problem_tags ?? [])
      .map((link) => link.tags?.name)
      .filter((name): name is string => Boolean(name))
      .sort((a, b) => a.localeCompare(b)),
    content: problemContentSchema.parse(data.content ?? {}),
    editorial: data.editorial,
    leetcodeUrl: data.leetcode_url,
  };
}
