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
import { KINDS, type Kind, type KindInfo } from "../../src/lib/spec/kinds";
import {
  AS_KINDS,
  COMPARE_MODES,
  DraftBundleSchema,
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
  /**
   * LeetCode's own statement, in paragraphs. It comes from the live fetch and is not
   * stored in facts.json, which keeps the statement as a link. Without it the model
   * has to infer the rule from the examples alone: #3561 was drafted that way, and it
   * guessed a different rule than the circular alphabet the statement describes.
   */
  statement?: string[];
  /** LeetCode's "Explanation:" lines, one per example: the rule in the author's words. */
  explanations?: string[];
};

export const DRAFT_SYSTEM =
  "You write one JSON document that describes how to teach a LeetCode problem as an animated walk-through. " +
  "Reply with that JSON and nothing else: no prose, no code fences.";

/**
 * The worked spec, shown to the model as the shape of a good reply.
 *
 * Written by hand and kept plain on purpose: one approach, two watched values, pointer
 * overlays, and notes that carry only `why`. It shows no `detail`, no `draw`, no `expr`
 * and no repeated marker key, because a model copies the example it is shown: the real
 * #11 spec taught a shape that cost a run.
 */
export function exampleBundle(): DraftBundle {
  return {
    pattern: "Two Pointers",
    compare: "exact",
    approaches: [
      {
        schema: 1,
        id: "two-pointers",
        label: "Two Pointers",
        summary:
          "Start at both ends and move the shorter wall inward, keeping the best area seen so far.",
        complexity: { time: "O(n)", space: "O(1)" },
        code: [
          "function maxArea(height) {",
          "  let left = 0;",
          "  let right = height.length - 1;",
          "  let best = 0;",
          "  // @step start",
          "  while (left < right) {",
          "    const area = Math.min(height[left], height[right]) * (right - left);",
          "    if (area > best) {",
          "      best = area;",
          "    }",
          "    // @step shrink",
          "    if (height[left] < height[right]) {",
          "      left = left + 1;",
          "    } else {",
          "      right = right - 1;",
          "    }",
          "  }",
          "  return best;",
          "}",
        ],
        watch: [
          {
            name: "height",
            label: "Heights",
            overlays: [
              { role: "pointer", var: "left" },
              { role: "pointer", var: "right" },
            ],
          },
          { name: "best", label: "Best area" },
        ],
        notes: {
          start: {
            why: "The widest container is the only place to start, because the width can only shrink from here.",
          },
          shrink: {
            why: "The shorter wall sets the water level, so moving it inward is the only way to find a higher one.",
          },
        },
      },
    ],
    rule: "Two walls hold water up to the shorter one, so move the shorter wall inward and keep the best area seen.",
    traces: [
      {
        example: 1,
        states: [
          "height = [1,8,6,2,5,4,8,3,7], left = 0, right = 8, best = 0",
          "area = min(1, 7) * 8 = 8, best = 8, left moves to 1",
          "area = min(8, 7) * 7 = 49, best = 49, right moves to 7",
          "49",
        ],
      },
      {
        example: 2,
        states: [
          "height = [1,1], left = 0, right = 1, best = 0",
          "area = min(1, 1) * 1 = 1, best = 1, right moves to 0",
          "1",
        ],
      },
    ],
    reference: [
      "function maxArea(height) {",
      "  let best = 0;",
      "  for (let i = 0; i < height.length; i += 1) {",
      "    for (let j = i + 1; j < height.length; j += 1) {",
      "      best = Math.max(best, Math.min(height[i], height[j]) * (j - i));",
      "    }",
      "  }",
      "  return best;",
      "}",
    ],
  };
}

const list = (items: readonly string[]) => items.join(", ");

/** The value tags a kind can be, in words a person reads. */
const TAG_WORDS: Record<string, string> = {
  num: "number",
  str: "string",
  bool: "boolean",
  arr: "array",
  map: "object or Map",
  set: "Set",
  nan: "NaN",
  inf: "Infinity",
};

/**
 * The drawable-vocabulary table, generated from kinds.ts so the prompt cannot drift
 * from the code that judges the reply. A model that reads this knows what an array
 * takes before it writes one.
 */
/** The overlay roles some v1 kind accepts: the only ones a reply can use. */
export function rolesInV1(): string[] {
  const roles = new Set<string>();
  for (const info of Object.values(KINDS)) for (const role of info.roles) roles.add(role);
  return [...roles].sort();
}

export function kindTable(): string {
  const rows = (Object.entries(KINDS) as [Kind, KindInfo][]).map(([kind, info]) => [
    kind,
    info.tags.map((tag) => TAG_WORDS[tag] ?? tag).join(" or "),
    info.roles.length > 0 ? info.roles.join(", ") : "none",
    info.tones ? "yes" : "no",
    info.needsAs ? "yes" : "no",
  ]);
  const head = ["kind", "records", "overlays", "tones", "as"];
  const widths = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (cells: string[]) =>
    "  " +
    cells
      .map((c, i) => c.padEnd(widths[i]))
      .join(" | ")
      .trimEnd();
  return [line(head), ...rows.map(line)].join("\n");
}

export function factsBlock(facts: Facts): string {
  const params = facts.signature.params.map((p) => p.name + ": " + p.type).join(", ");
  const examples = facts.examples
    .map((e) => "  " + JSON.stringify(e.args) + " -> " + JSON.stringify(e.expected))
    .join("\n");
  return [
    "PROBLEM " + facts.number + ": " + facts.title + " (" + facts.difficulty + ")",
    "Function: " + facts.signature.name + "(" + params + ") returns " + facts.signature.returns,
    ...(facts.statement && facts.statement.length > 0
      ? [
          "STATEMENT (from LeetCode, read-only; reason from it, never copy it into a field)",
          ...facts.statement.map((paragraph) => "  " + paragraph),
        ]
      : []),
    ...(facts.explanations && facts.explanations.length > 0
      ? [
          "Example explanations (LeetCode's own words, read-only):",
          ...facts.explanations.map(
            (line, index) => "  Example " + String(index + 1) + ": " + line,
          ),
        ]
      : []),
    "Constraints:",
    ...facts.constraints.map((c) => "  " + c),
    "Examples (arguments -> expected result):",
    examples,
  ].join("\n");
}

export const RULES = [
  "THE REPLY",
  "One JSON object with exactly these keys, in this order: rule, traces, pattern, compare, approaches, reference.",
  "Do not write number, schema at the top level, generated, layout, views, input or examples. Code derives them.",
  "",
  "rule: one sentence that says what the problem asks for, every special case included. No digits, no braces.",
  "traces: one per example, in example order: { example: <1-based number>, states: [<the walk from the input to the answer>] }.",
  "  The last state of every trace MUST be the example's expected output, exactly as LeetCode writes it. Code checks this before anything runs: a trace that ends somewhere else means you read the problem wrong, and the fix is to read it again, not to change the trace.",
  "  A decision problem ends on the bare answer: states: [..., \"false\"]. A state that ends on a sentence carrying the answer, such as \"stack pops '(', mismatch with ']', false\", is rejected: the walk has to say what it concluded, in the answer's own words.",
  "",
  "CLOSED VOCABULARY (any other value is rejected)",
  "pattern: one of " + list(PATTERNS.map((p) => p.name)),
  "compare: one of " + list(COMPARE_MODES) + " (how two answers are judged equal)",
  "watch overlay role: one of " +
    list(rolesInV1()) +
    " (which kind takes which is the table below)",
  "watch as: one of " +
    list(AS_KINDS) +
    " (only a stack or a queue needs it; arrays, maps and sets are inferred)",
  "watch tones: one of " + list(TONE_RULES) + " (leave out unless one fits exactly)",
  "",
  "WHAT EACH KIND MAY CARRY (generated from kinds.ts, the same table that judges you)",
  kindTable(),
  "",
  "An overlay hangs on the array it indexes: a pointer's var is the index variable, never the array.",
  "An index variable lives in an overlay, never in watch as well.",
  "visited needs a boolean array or a Set, not a number.",
  "Every name in watch is a variable the code declares. A value the code computes (a mid, a sum, a length) is not watchable: watch the declared variables it comes from.",
  "A name is drawn once.",
  "The picture holds one canvas plus at most two panels of at most three views each, so at most seven drawn entries in all.",
  "",
  "THE FOUR MISTAKES REAL RUNS MADE (each was rejected; do not repeat them)",
  '1. an array with a current overlay: { name: "nums", overlays: [{ role: "current", var: "mid" }] }. An array takes pointer, range or visited, never current.',
  '   RIGHT: { role: "pointer", var: "mid" }.',
  '2. visited on a number: { role: "visited", var: "mid" } where mid is a number. visited needs a boolean array or a Set.',
  '   RIGHT: watch the boolean array or the Set you keep, or use { role: "pointer", var: "mid" } for one index.',
  '3. watching a value the code does not declare: watch: ["mid"] where mid is computed inside the loop. Only declared variables are watchable.',
  "   RIGHT: watch the declared variables mid comes from, and name them with pointer overlays.",
  '4. an index variable in watch as well as in an overlay: watch: ["left", { name: "nums", overlays: [{ role: "pointer", var: "left" }] }]. A name is drawn once.',
  "   RIGHT: left stays in the overlay only.",
  "",
  "approaches (one to three, each a different strategy, schema 1)",
  "id: kebab-case, unique in the problem. label: 3 to 60 characters. summary: 10 to 300 characters, shown on the page. complexity: { time, space }.",
  "code: plain JavaScript (no types), one string per line, one function named exactly as the signature says. Use only variables declared in that function.",
  "Beats are the marker lines. A marker is a comment line `// @step <key>` placed after the statement whose result it shows. The key uses letters, digits, - and _. Add `if <js expression>` to record the beat only when it is true. A key may repeat. The returned answer is not a beat.",
  "Place a marker after each statement that changes something the picture shows; a loop that sets a pointer and then moves a bound is usually two markers; never add a marker that shows nothing new.",
  "A marker that shows the item at an index goes BEFORE the line that moves that index on. A pointer that has already moved sits on the next item, and the picture then contradicts its own note.",
  "`beats` is only a ceiling (3 to 40); leave it out unless 16 is too few.",
  "Every loop that changes a watched value must hold a marker. A marker must not follow return, throw, break or continue.",
  "",
  "watch (1 to 12 entries, the variables worth drawing)",
  "A string is a variable name; its kind is inferred from the value. An object adds: as, overlays [{ role, var, label?, clamp? }], tones, label, emphasis, hint.",
  "overlays attach to the array they index: a pointer's var is the index variable. clamp draws an out-of-range index on the nearest cell.",
  "Only an array takes an overlay. A string is one value, so a pointer into it needs `s.split('')` watched as an array, with the index variable as that array's overlay.",
  "",
  "notes (optional, keyed by marker key; every key must be a marker in code)",
  "why: at most 140 characters. It must contain NO digits and NO braces. Say why the step is taken, never a number.",
  "",
  "reference (write it last, after the solution)",
  "A plain JavaScript brute force with the same function name and parameters as the solution, one string per line. Write it from the statement, not from the solution you just wrote: it is the second answer the differential check compares against, and a copy of the solution agrees with it for the same wrong reason.",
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
    "WORKED EXAMPLE (one approach; your reply has this shape)",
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
