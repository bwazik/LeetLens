/**
 * draft.ts - the model's one call on the spec path (stage S2).
 *
 * The model gets the problem's facts, the closed vocabulary and one worked spec,
 * and writes one JSON document: a DraftBundle (pattern, compare, reference,
 * approaches). Nothing else is asked of it. Layout, views, notes text, input,
 * bounds and index are derived by code from this.
 *
 * This file builds the prompt, makes the call and runs check A1 (the reply parses
 * and obeys the closed vocabulary). It runs no model code: that is A2 to A4 and B.
 * Retrying and fallback are the controller's job, not this file's.
 *
 * Every list the prompt shows (roles, kinds, tone rules, compare modes, patterns)
 * is read from schema.ts and patterns.ts, so the prompt cannot drift from the
 * schema that judges the reply.
 */
import { z } from "zod";
import { PATTERNS } from "../../src/demos/patterns";
import example from "../../src/problems/11-container-with-most-water/spec.json";
import {
  AS_KINDS,
  COMPARE_MODES,
  DraftBundleSchema,
  ROLES,
  TONE_RULES,
  issuesOf,
  type DraftBundle,
} from "../../src/lib/spec/schema";
import type { LlmClient, LlmResult } from "../llm/types";
import { MODE_TOKENS } from "../llm/modes";

export type Facts = {
  number: number;
  title: string;
  difficulty: string;
  signature: { name: string; params: { name: string; type: string }[]; returns: string };
  constraints: string[];
  examples: { args: Record<string, unknown>; expected: unknown }[];
};

export const DRAFT_SYSTEM =
  "You write one JSON document that describes how to teach a LeetCode problem as an animated walk-through. " +
  "Reply with that JSON and nothing else: no prose, no code fences.";

/** The worked spec, shown to the model as the shape of a good reply. It is the real #11 spec, not a copy. */
export function exampleBundle(): DraftBundle {
  // A copy: the json import is shared, and a caller that edits it must not change the prompt.
  return structuredClone({
    pattern: example.pattern,
    compare: example.compare as DraftBundle["compare"],
    reference: example.reference,
    approaches: example.approaches as DraftBundle["approaches"],
  });
}

const list = (items: readonly string[]) => items.join(", ");

export function factsBlock(facts: Facts): string {
  const params = facts.signature.params.map((p) => p.name + ": " + p.type).join(", ");
  const examples = facts.examples
    .map((e) => "  " + JSON.stringify(e.args) + " -> " + JSON.stringify(e.expected))
    .join("\n");
  return [
    "PROBLEM " + facts.number + ": " + facts.title + " (" + facts.difficulty + ")",
    "Function: " + facts.signature.name + "(" + params + ") returns " + facts.signature.returns,
    "Constraints:",
    ...facts.constraints.map((c) => "  " + c),
    "Examples (arguments -> expected result):",
    examples,
  ].join("\n");
}

export const RULES = [
  "THE REPLY",
  "One JSON object with exactly these keys: pattern, compare, reference, approaches.",
  "Do not write number, schema at the top level, generated, layout, views, input or examples. Code derives them.",
  "",
  "CLOSED VOCABULARY (any other value is rejected)",
  "pattern: one of " + list(PATTERNS.map((p) => p.name)),
  "compare: one of " + list(COMPARE_MODES) + " (how two answers are judged equal)",
  "watch overlay role: one of " + list(ROLES),
  "watch as: one of " +
    list(AS_KINDS) +
    " (only a stack or a queue needs it; arrays, maps and sets are inferred)",
  "watch tones: one of " + list(TONE_RULES) + " (leave out unless one fits exactly)",
  "",
  "reference",
  "A plain JavaScript brute force with the same function name and parameters as the solution, one string per line. It is the independent second answer, so do not copy the solution's approach.",
  "",
  "approaches (one to three, each a different strategy, schema 1)",
  "id: kebab-case, unique in the problem. label: 3 to 60 characters. summary: 10 to 300 characters, shown on the page. complexity: { time, space }.",
  "code: plain JavaScript (no types), one string per line, one function named exactly as the signature says. Use only variables declared in that function.",
  "Beats are the marker lines. A marker is a comment line `// @step <key>` placed after the statement whose result it shows. The key uses letters, digits, - and _. Add `if <js expression>` to record the beat only when it is true. A key may repeat. The returned answer is not a beat.",
  "Aim for between 5 and 16 beats on a typical input. `beats` is only a ceiling (5 to 40); leave it out unless 16 is too few.",
  "Every loop that changes a watched value must hold a marker. A marker must not follow return, throw, break or continue.",
  "",
  "watch (1 to 12 entries, the variables worth drawing)",
  "A string is a variable name; its kind is inferred from the value. An object adds: as, overlays [{ role, var, label?, clamp? }], expr (a computed value, then name is only a label), tones, label, emphasis, hint, draw.",
  "overlays attach to the array they index: a pointer's var is the index variable. clamp draws an out-of-range index on the nearest cell.",
  "draw: false records a value at every beat without drawing it, so a note's detail can cite it. It needs expr.",
  "",
  "notes (optional, keyed by marker key; every key must be a marker in code)",
  "why: at most 140 characters. It must contain NO digits and NO braces. Say why the step is taken, never a number.",
  "detail: at most 200 characters. Digits are not allowed outside a placeholder. Write {name} where a tracked value goes (name is a watch entry); the run fills it in.",
  "",
  "Never write a number into text. Numbers come from the run, so a typed one goes stale.",
].join("\n");

/** What an earlier attempt learned, for a re-draft on another tier. One line per failure. */
export interface DraftOptions {
  digest?: string[];
  /** Router tiers to try last, for a re-draft on another tier. */
  avoidTiers?: string[];
}

export function draftPrompt(facts: Facts, options: DraftOptions = {}): string {
  const parts = [
    RULES,
    "",
    "WORKED EXAMPLE (problem 11, one approach; your reply has this shape)",
    JSON.stringify(exampleBundle(), null, 1),
    "",
    factsBlock(facts),
  ];
  if (options.digest && options.digest.length > 0) {
    parts.push(
      "",
      "AN EARLIER ATTEMPT FAILED THESE CHECKS. Write a fresh reply that avoids them:",
      ...options.digest.map((line) => "  " + line),
    );
  }
  parts.push("", "Write the JSON now.");
  return parts.join("\n");
}

export type DraftParse =
  { ok: true; bundle: DraftBundle } | { ok: false; check: "A1"; issues: string[] };

/** The JSON object in a reply, with a code fence or stray prose around it tolerated. */
export function jsonOf(text: string): unknown {
  let body = text.trim();
  const fence = /^```[a-z]*\s*([\s\S]*?)\s*```$/i.exec(body);
  if (fence) body = fence[1];
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("the reply holds no JSON object");
  return JSON.parse(body.slice(start, end + 1));
}

/** Check A1: parse the reply and judge it by the closed schema. Enum errors name the allowed values. */
export function parseDraft(text: string, finishReason?: LlmResult["finishReason"]): DraftParse {
  if (finishReason === "length")
    return {
      ok: false,
      check: "A1",
      issues: ["the reply was cut off at the token limit; write less"],
    };
  let value: unknown;
  try {
    value = jsonOf(text);
  } catch (error) {
    return {
      ok: false,
      check: "A1",
      issues: [
        "the reply is not valid JSON: " + (error instanceof Error ? error.message : String(error)),
      ],
    };
  }
  const parsed = DraftBundleSchema.safeParse(value);
  if (parsed.success) return { ok: true, bundle: parsed.data };
  return { ok: false, check: "A1", issues: issuesOf(parsed.error as z.ZodError) };
}

export interface DraftResult {
  /** The parse of the reply. A provider failure throws instead: it is not an A1 failure. */
  parse: DraftParse;
  llm: LlmResult;
  prompt: string;
}

/** One model call for the first draft (or a re-draft with a digest), then A1. */
export async function draft(
  client: LlmClient,
  facts: Facts,
  options: DraftOptions & { attempt?: number } = {},
): Promise<DraftResult> {
  const prompt = draftPrompt(facts, options);
  const llm = await client.generate({
    system: DRAFT_SYSTEM,
    prompt,
    maxTokens: MODE_TOKENS.draft,
    json: true,
    ...(options.avoidTiers ? { avoidTiers: options.avoidTiers } : {}),
    meta: { stage: options.digest ? "redraft" : "draft", attempt: options.attempt ?? 1 },
  });
  return { parse: parseDraft(llm.text, llm.finishReason), llm, prompt };
}
