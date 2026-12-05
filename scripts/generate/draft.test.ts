import { describe, expect, it } from "vitest";
import { PATTERNS } from "../../src/demos/patterns";
import facts11 from "../../src/problems/11-container-with-most-water/facts.json";
import {
  AS_KINDS,
  COMPARE_MODES,
  DraftBundleSchema,
  ROLES,
  TONE_RULES,
} from "../../src/lib/spec/schema";
import { draft, draftPrompt, exampleBundle, parseDraft } from "./draft";
import type { LlmClient, LlmRequest } from "../llm/types";

const facts = facts11 as Parameters<typeof draftPrompt>[0];

describe("the draft prompt", () => {
  const prompt = draftPrompt(facts);

  it("shows every value of every closed list, read from the schema", () => {
    for (const v of [...ROLES, ...AS_KINDS, ...TONE_RULES, ...COMPARE_MODES])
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
