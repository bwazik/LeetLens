import { describe, expect, it } from "vitest";
import { PROBLEMS } from ".";

/** Every string in the record except the link, so a pasted statement shows up. */
function texts(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) for (const item of value) texts(item, out);
  else if (value && typeof value === "object") {
    for (const [key, inner] of Object.entries(value)) if (key !== "url") texts(inner, out);
  }
  return out;
}

/**
 * Where each problem's words came from, checked rather than promised.
 *
 * The statement is not ours to publish, so the record carries a link and, only
 * once a person has fetched and read it, a hash of what they read. These tests
 * hold every problem in the registry to that: a link and no text, our own
 * examples, one entry per approach, and a date the gates passed.
 */
describe.each(PROBLEMS.map((problem) => [problem.id, problem] as const))(
  "provenance, %s",
  (_id, problem) => {
    const record = problem.provenance;

    it("is about this problem, and lists its approaches in order", () => {
      expect(record.id).toBe(problem.id);
      expect(record.approaches.map((entry) => entry.id)).toEqual(
        problem.approaches.map((approach) => approach.id),
      );
      expect(record.title.length).toBeGreaterThan(3);
    });

    it("links the statement instead of copying it", () => {
      expect(record.statement.url).toMatch(/^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/$/);
      expect(record.examples).toBe("written here");
      // No field is long enough to hold a paragraph of somebody else's prose.
      for (const text of texts(record)) {
        expect(text.length, `"${text.slice(0, 40)}..." is too long for a record`).toBeLessThan(121);
      }
    });

    it("carries a hash only when somebody fetched and read the statement", () => {
      const statement = record.statement;
      if (statement.fetched) {
        expect(statement.hash).toMatch(/^[0-9a-f]{64}$/);
        expect(statement.reviewedBy.length).toBeGreaterThan(2);
        expect(statement.reviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      } else {
        expect(statement).not.toHaveProperty("hash");
      }
    });

    it("describes a model's work only with a hash, a try count and a gate line", () => {
      const generated = record.generated;
      if (generated === undefined) return;
      expect(generated.promptHash).toMatch(/^[0-9a-f]{64}$/);
      expect(generated.attempts).toBeGreaterThan(0);
      expect(generated.gates.length).toBeGreaterThan(5);
    });

    it("says the C# panel is a mirror, and when the gates last passed", () => {
      expect(record.csharp).toBe("mirror of the executed source, checked by hand");
      expect(record.verified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  },
);
