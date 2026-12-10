import { cacheLife, cacheTag } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import type { Plan } from "../plan";
import { parsePlan } from "../schema";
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
    .select("leetcode_number, slug, title, difficulty, problem_tags(tags(name))")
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

/** One stored case plan: the exact field values it was built from, and the plan. */
export interface StoredCasePlan {
  values: Record<string, string>;
  plan: Plan;
}

/** Example plans per approach slug, as published by the seed (`--traces`). */
export type StoredCasePlans = Record<string, StoredCasePlan[]>;

/**
 * One approach as published in the database: its row metadata plus the
 * stored payload (fields, phase-2 bundle text, and its example cases).
 * This is everything the site needs to render a problem with no demo folder
 * in the bundle: cases to draw, fields to edit, and the bundle the trace
 * endpoint executes for a visitor's own input.
 */
export interface StoredBundle {
  slug: string;
  name: string;
  idea: string;
  position: number;
  isDefault: boolean;
  bundleText: string;
  fields: {
    name: string;
    label: string;
    hint?: string;
    value: string;
    placeholder?: string;
    wide?: boolean;
  }[];
  cases: StoredCasePlan[];
}

function storedCases(value: unknown): StoredCasePlan[] {
  if (!value || typeof value !== "object") return [];
  const cases = (value as { cases?: unknown }).cases;
  if (!Array.isArray(cases)) return [];
  const out: StoredCasePlan[] = [];
  for (const entry of cases) {
    if (!entry || typeof entry !== "object") continue;
    const { values, plan } = entry as { values?: unknown; plan?: unknown };
    if (!values || typeof values !== "object" || Array.isArray(values)) continue;
    const record: Record<string, string> = {};
    let ok = true;
    for (const [name, field] of Object.entries(values)) {
      if (typeof field !== "string") {
        ok = false;
        break;
      }
      record[name] = field;
    }
    if (!ok) continue;
    try {
      out.push({ values: record, plan: parsePlan(plan) });
    } catch {
      // A stored plan that no longer validates is skipped, never half-drawn:
      // the caller falls back to building from the demo folder.
    }
  }
  return out;
}

function storedFields(value: unknown): StoredBundle["fields"] {
  if (!Array.isArray(value)) return [];
  const out: StoredBundle["fields"] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const field = entry as Record<string, unknown>;
    if (typeof field.name !== "string" || typeof field.label !== "string") continue;
    out.push({
      name: field.name,
      label: field.label,
      hint: typeof field.hint === "string" ? field.hint : undefined,
      value: typeof field.value === "string" ? field.value : "",
      placeholder: typeof field.placeholder === "string" ? field.placeholder : undefined,
      wide: field.wide === true ? true : undefined,
    });
  }
  return out;
}

/**
 * The approaches published into `approaches`/`traces` for one problem, in
 * position order. Phase 1 drew their stored example plans; phase 2 also
 * executes their bundles for visitor-typed inputs (`/api/trace`) and can
 * render a problem whose folder is not in the deployed bundle at all.
 */
export async function getStoredBundles(slug: string): Promise<StoredBundle[]> {
  "use cache";
  cacheTag(PROBLEMS_TAG, problemTag(slug));
  cacheLife("days");

  const { data, error } = await createServerClient()
    .from("problems")
    .select("approaches(slug, name, idea, position, traces(plan))")
    .eq("slug", slug)
    .eq("published", true)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) throw new Error(`stored plans ${slug}: ${error.message}`);
  if (!data) return [];

  const approaches = (data.approaches ?? []) as unknown as {
    slug: string;
    name: string | null;
    idea: string | null;
    position: number | null;
    traces: { plan: unknown } | { plan: unknown }[] | null;
  }[];
  const out: StoredBundle[] = [];
  for (const approach of approaches) {
    const trace = Array.isArray(approach.traces) ? approach.traces[0] : approach.traces;
    const payload = (trace?.plan ?? {}) as Record<string, unknown>;
    out.push({
      slug: approach.slug,
      name: approach.name ?? approach.slug,
      idea: approach.idea ?? "",
      position: approach.position ?? 0,
      isDefault: payload.isDefault === true,
      bundleText: typeof payload.bundleText === "string" ? payload.bundleText : "",
      fields: storedFields(payload.fields),
      cases: storedCases(payload),
    });
  }
  out.sort((a, b) => a.position - b.position);
  return out;
}

/** Stored example plans by approach slug, derived from the bundles above. */
export async function getStoredCasePlans(slug: string): Promise<StoredCasePlans> {
  const bundles = await getStoredBundles(slug);
  const out: StoredCasePlans = {};
  for (const bundle of bundles) {
    if (bundle.cases.length > 0) out[bundle.slug] = bundle.cases;
  }
  return out;
}
