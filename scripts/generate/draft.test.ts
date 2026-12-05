import { describe, expect, it } from "vitest";
import { PATTERNS } from "../../src/demos/patterns";
import facts11 from "../../src/problems/11-container-with-most-water/facts.json";
import { AS_KINDS, COMPARE_MODES, DraftBundleSchema, TONE_RULES } from "../../src/lib/spec/schema";
import { KINDS } from "../../src/lib/spec/kinds";
import {
  draft,
  draftPrompt,
  exampleBundle,
  factsBlock,
  kindTable,
  parseDraft,
  rolesInV1,
} from "./draft";
import { checkStatic } from "./static";
import type { LlmClient, LlmRequest } from "../llm/types";

const facts = facts11 as Parameters<typeof draftPrompt>[0];

describe("the draft prompt", () => {
  const prompt = draftPrompt(facts);

  it("shows every value of every closed list, read from the schema", () => {
    // Roles are listed as the ones a v1 kind accepts: a role no kind takes would be a
    // value the schema allows and the compiler rejects.
    expect(rolesInV1()).toEqual(
      [...new Set(Object.values(KINDS).flatMap((info) => info.roles))].sort(),
    );
    for (const v of [...rolesInV1(), ...AS_KINDS, ...TONE_RULES, ...COMPARE_MODES])
      expect(prompt).toContain(v);
    for (const p of PATTERNS) expect(prompt).toContain(p.name);
  });

  it("carries the facts: function, constraints, examples with expected results", () => {
    expect(prompt).toContain("maxArea(height: integer[])");
    expect(prompt).toContain("2 <= n <= 10^5");
    expect(prompt).toContain('{"height":[1,8,6,2,5,4,8,3,7]} -> 49');
  });

  it("states the rules code enforces, so the model hears them first", () => {
    expect(prompt).toContain("NO digits");
    expect(prompt).toContain("// @step <key>");
    expect(prompt).toContain("140");
  });

  it("is small enough for the smallest tier (about 8K tokens per minute)", () => {
    expect(prompt.length / 3).toBeLessThan(3500);
  });

  it("adds a digest only when an earlier attempt failed", () => {
    expect(prompt).not.toContain("EARLIER ATTEMPT");
    expect(draftPrompt(facts, { digest: ["A2 names: nope"] })).toContain("A2 names: nope");
  });
});

describe("the worked example", () => {
  it("is itself a valid reply, so the example can never teach a rejected shape", () => {
    expect(DraftBundleSchema.safeParse(exampleBundle()).success).toBe(true);
  });

  it("passes A2 to A4 too, so the shape it teaches is one the checks accept", () => {
    const stat = checkStatic(exampleBundle(), facts11.signature);
    expect(stat.issues.map((issue) => issue.check + "/" + issue.rule)).toEqual([]);
    expect(stat.ok).toBe(true);
  });
});

describe("the drawable vocabulary", () => {
  it("lists every kind with the overlays it may carry, generated from kinds.ts", () => {
    const table = kindTable();
    for (const kind of ["scalar", "array", "stack", "queue", "map", "set"])
      expect(table).toContain(kind.padEnd(7));
    expect(table).toContain("pointer, range, visited");
    expect(table).toMatch(/scalar\s+\| number or string/);
  });

  it("is in the prompt, with the four mistakes real runs made", () => {
    const prompt = draftPrompt(facts);
    expect(prompt).toContain("WHAT EACH KIND MAY CARRY");
    expect(prompt).toContain("THE FOUR MISTAKES REAL RUNS MADE");
    expect(prompt).toContain("An array takes pointer, range or visited, never current");
    expect(prompt).toContain("visited needs a boolean array or a Set, not a number");
    expect(prompt).toContain("Only declared variables are watchable");
    expect(prompt).toContain("A name is drawn once");
  });
});

describe("the statement", () => {
  it("goes into the facts block when the fetch brought it", () => {
    const block = factsBlock({
      ...facts,
      statement: ["Remove the leftmost adjacent pair that is consecutive in the alphabet."],
    });
    expect(block).toContain("STATEMENT (from LeetCode, read-only");
    expect(block).toContain("consecutive in the alphabet");
  });

  it("is left out, not faked, when there is none", () => {
    expect(factsBlock(facts)).not.toContain("STATEMENT (");
  });
});

describe("A1: parsing the reply", () => {
  const good = JSON.stringify(exampleBundle());

  it("accepts the bundle, bare or in a code fence or with prose around it", () => {
    expect(parseDraft(good).ok).toBe(true);
    expect(parseDraft("```json\n" + good + "\n```").ok).toBe(true);
    expect(parseDraft("Here it is: " + good + " Done.").ok).toBe(true);
  });

  it("says a reply cut off at the token limit is cut off, not malformed", () => {
    const r = parseDraft(good.slice(0, 50), "length");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues[0]).toContain("cut off");
  });

  it("names unparsable text", () => {
    const r = parseDraft("I cannot do that.");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues[0]).toContain("no JSON object");
  });

  it("lists the allowed values when an enum is wrong", () => {
    const bad = exampleBundle();
    (bad as { pattern: string }).pattern = "Dynamic Magic";
    const r = parseDraft(JSON.stringify(bad));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues.join(" ")).toContain("Two Pointers");
  });

  it("refuses a digit in a why with the rule's own message", () => {
    const bad = exampleBundle();
    bad.approaches[0].notes = { init: { why: "Start at index 0." } };
    const r = parseDraft(JSON.stringify(bad));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues.join(" ")).toContain("must not contain digits");
  });

  it("refuses a key the model was told not to write", () => {
    const r = parseDraft(JSON.stringify({ ...exampleBundle(), layout: {} }));
    expect(r.ok).toBe(false);
  });
});

describe("draft(): one call", () => {
  it("makes exactly one request, with the draft token cap and JSON mode, and parses the answer", async () => {
    const seen: LlmRequest[] = [];
    const client: LlmClient = {
      async generate(request) {
        seen.push(request);
        return {
          text: JSON.stringify(exampleBundle()),
          provider: "fake",
          model: "m",
          finishReason: "stop",
        };
      },
    };
    const result = await draft(client, facts);
    expect(seen).toHaveLength(1);
    expect(seen[0].maxTokens).toBe(3000);
    expect(seen[0].json).toBe(true);
    expect(seen[0].meta?.stage).toBe("draft");
    expect(result.parse.ok).toBe(true);
  });

  it("lets a provider failure throw: it is the router's, not an A1 failure", async () => {
    const client: LlmClient = {
      async generate() {
        throw new Error("503");
      },
    };
    await expect(draft(client, facts)).rejects.toThrow("503");
  });
});
