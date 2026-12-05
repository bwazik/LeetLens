/**
 * repair.ts - what the model is asked after a check failed, and how its answer
 * is folded back in.
 *
 * A repair patches fields. The model gets the previous draft and the failures and
 * replies with only what must change: `pattern`, `compare`, `reference`, or
 * `approaches` entries that carry the approach `id` and the fields to replace. The
 * rest stays as it was, so a repair cannot lose what already worked. The merged
 * draft goes through the same A1 as a first draft.
 */
import { DraftBundleSchema, issuesOf, type DraftBundle } from "../../src/lib/spec/schema";
import type { LlmResult } from "../llm/types";
import { RULES, factsBlock, jsonOf, type DraftParse, type Facts } from "./draft";

export const REPAIR_SYSTEM =
  "You fix one JSON document that describes how to teach a LeetCode problem as an animated walk-through. " +
  "You are given an earlier draft that failed checks. Reply with JSON that holds only the fields that must change, " +
  "and nothing else: no prose, no code fences.";

export function repairPrompt(facts: Facts, previous: DraftBundle, failures: string[]): string {
  return [
    RULES,
    "",
    factsBlock(facts),
    "",
    "YOUR EARLIER DRAFT",
    JSON.stringify(previous),
    "",
    "IT FAILED THESE CHECKS",
    ...failures.map((line) => "  " + line),
    "",
    "Each line is one violation: the check and rule, where in your draft it sits, what you put there, what the rule allows, and the fix.",
    "If a line is about the answer (B1 to B4), do this first: hand-trace example 1 step by step, compare the last state with LeetCode's expected output, and only then write code that reproduces that trace.",
    "Fix every violation a line names, and change nothing that is not named.",
    "",
    "Reply with JSON that holds ONLY the fields to change, and nothing that is already right.",
    "Allowed keys: rule, traces, pattern, compare, reference, approaches.",
    'Inside approaches, each entry has the approach "id" and only the fields to replace (code, watch, notes, summary, label, complexity, beats). A field you send replaces the old one whole.',
  ].join("\n");
}

const TOP = ["rule", "traces", "pattern", "compare", "reference", "approaches"];

/** Fold a repair reply into the previous draft, then judge the result as A1 judges a first draft. */
export function parseRepair(
  text: string,
  previous: DraftBundle,
  finishReason?: LlmResult["finishReason"],
): DraftParse {
  const fail = (...issues: string[]): DraftParse => ({ ok: false, check: "A1", issues });
  if (finishReason === "length")
    return fail("the reply was cut off at the token limit; write less");
  let patch: unknown;
  try {
    patch = jsonOf(text);
  } catch (error) {
    return fail(
      "the reply is not valid JSON: " + (error instanceof Error ? error.message : String(error)),
    );
  }
  if (typeof patch !== "object" || patch === null || Array.isArray(patch))
    return fail("the reply must be a JSON object");
  const body = patch as Record<string, unknown>;
  const unknown = Object.keys(body).filter((k) => !TOP.includes(k));
  if (unknown.length > 0)
    return fail("unknown key " + unknown.join(", ") + "; the allowed keys are " + TOP.join(", "));

  const merged: Record<string, unknown> = structuredClone(previous);
  for (const key of ["pattern", "compare", "reference"] as const)
    if (key in body) merged[key] = body[key];
  if ("approaches" in body) {
    if (!Array.isArray(body.approaches)) return fail("approaches must be a list");
    const list = merged.approaches as Record<string, unknown>[];
    for (const entry of body.approaches as unknown[]) {
      if (
        typeof entry !== "object" ||
        entry === null ||
        typeof (entry as { id?: unknown }).id !== "string"
      )
        return fail("every approaches entry needs the approach id");
      const id = (entry as { id: string }).id;
      const at = list.findIndex((a) => a.id === id);
      if (at >= 0) list[at] = { ...list[at], ...(entry as object) };
      else list.push(entry as Record<string, unknown>);
    }
  }
  const parsed = DraftBundleSchema.safeParse(merged);
  if (parsed.success) return { ok: true, bundle: parsed.data };
  return fail(...issuesOf(parsed.error));
}
