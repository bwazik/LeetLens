/**
 * reference.ts - the second, blind answer.
 *
 * B3 compares the solution against the reference. When one reply writes both, the
 * reference is written after the solution and copies its reading of the problem, so
 * the two agree for the same wrong reason (plan risk R3, seen on #3561). This call
 * fixes that: it runs after the solution has passed its static checks and sees only
 * the facts, the statement and the signature, never the draft's code.
 *
 * The reply is a plain JavaScript brute force, one string per line, in the same
 * shape as a draft's `reference` field, so it replaces that field whole.
 */
import type { LlmClient } from "../llm/types";
import { MODE_TOKENS } from "../llm/modes";
import { factsBlock, jsonOf, type Facts } from "./draft";

export const REFERENCE_SYSTEM =
  "You write one plain JavaScript function that solves a LeetCode problem the slow, obvious way. " +
  "You are the second opinion: another program will be compared against yours, so it must be right. " +
  "Reply with JSON only: no prose, no code fences.";

export function referencePrompt(facts: Facts): string {
  return [
    factsBlock(facts),
    "",
    "Write a plain JavaScript brute force that returns the same answer the problem asks for.",
    "- One function, named exactly as the signature says, with exactly those parameters.",
    "- The obvious, slow way: walk every candidate. No clever trick, no early shortcut that could be wrong.",
    "- No types, no imports, no console output. One string per line.",
    '- Reply as JSON: {"reference": ["function f(...) {", "  ...", "}"]}',
    "",
    "Write the JSON now.",
  ].join("\n");
}

export type ReferenceParse = { ok: true; lines: string[] } | { ok: false; issues: string[] };

export function parseReference(text: string, finishReason?: string): ReferenceParse {
  if (finishReason === "length")
    return { ok: false, issues: ["the reference was cut off at the token limit; write less"] };
  let body: unknown;
  try {
    body = jsonOf(text);
  } catch (error) {
    return {
      ok: false,
      issues: ["the reference is not valid JSON: " + (error instanceof Error ? error.message : "")],
    };
  }
  const asList = (value: unknown): unknown[] | null => (Array.isArray(value) ? value : null);
  const lines = asList(body) ?? asList((body as { reference?: unknown } | null)?.reference ?? null);
  if (!lines) return { ok: false, issues: ['the reference must be {"reference": ["line", ...]}'] };
  if (!lines.every((line): line is string => typeof line === "string"))
    return { ok: false, issues: ["every line of the reference must be a string"] };
  if (lines.length === 0) return { ok: false, issues: ["the reference is empty"] };
  return { ok: true, lines };
}

/** Ask once, blind. A failure here is not a check failure: the draft keeps its own reference. */
export async function draftReference(
  client: LlmClient,
  facts: Facts,
  attempt: number,
): Promise<{ parse: ReferenceParse; tier: string; provider: string; model: string }> {
  const llm = await client.generate({
    system: REFERENCE_SYSTEM,
    prompt: referencePrompt(facts),
    maxTokens: MODE_TOKENS.repair,
    json: true,
    meta: { stage: "reference", attempt },
  });
  return {
    parse: parseReference(llm.text, llm.finishReason),
    tier: llm.tier ?? llm.provider + "/" + llm.model,
    provider: llm.provider,
    model: llm.model,
  };
}
