import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const DIR = path.join(__dirname, "fixtures");
const files = readdirSync(DIR).filter((name) => name.endsWith(".json"));

/** The raw GraphQL `question` objects the M3 spike saw, kept so parsers are tested offline. */
describe("LeetCode fixtures", () => {
  it("holds the eleven problems the spike and the plan's examples use", () => {
    expect(files.map((f) => f.replace(".json", "")).sort()).toEqual([
      "container-with-most-water",
      "daily-temperatures",
      "decode-string",
      "largest-rectangle-in-histogram",
      "merge-sorted-array",
      "merge-two-sorted-lists",
      "min-stack",
      "minimum-path-sum",
      "path-sum",
      "sliding-window-maximum",
      "two-sum",
    ]);
  });

  it.each(files)("%s has the fields the facts stage reads", (file) => {
    const q = JSON.parse(readFileSync(path.join(DIR, file), "utf8")) as Record<string, string>;
    expect(q.titleSlug).toBe(file.replace(".json", ""));
    expect(Number(q.questionFrontendId)).toBeGreaterThan(0);
    expect(["Easy", "Medium", "Hard"]).toContain(q.difficulty);
    expect(() => JSON.parse(q.metaData)).not.toThrow();
    expect(q.exampleTestcases.length).toBeGreaterThan(0);
    // Older problems show examples in <pre> blocks, newer ones (Two Sum) in paragraphs.
    expect(q.content).toMatch(/Output:/);
  });
});
