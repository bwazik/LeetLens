import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { NeedsFacts } from "./codec";
import { folderFor, runFacts } from "./facts-cli";

const fixture = (name: string) =>
  JSON.parse(readFileSync(path.join(__dirname, "fixtures", name + ".json"), "utf8"));

/** A LeetCode that answers every query with one fixture. */
function fakeLeetCode(name: string, seen: string[] = []): typeof fetch {
  const question = fixture(name);
  return (async (_url: unknown, init?: RequestInit) => {
    seen.push(JSON.parse(String(init?.body)).variables.titleSlug);
    return new Response(JSON.stringify({ data: { question } }));
  }) as unknown as typeof fetch;
}
const root = () => mkdtempSync(path.join(os.tmpdir(), "facts-"));
const index = {
  fetchedAt: "t",
  total: 2,
  problems: [
    { number: 64, slug: "minimum-path-sum", title: "Minimum Path Sum", paidOnly: false },
    {
      number: 21,
      slug: "merge-two-sorted-lists",
      title: "Merge Two Sorted Lists",
      paidOnly: false,
    },
  ],
};

describe("npm run facts", () => {
  it("names the folder like the generator does", () => {
    expect(folderFor(64, "minimum-path-sum")).toBe("minimumPathSum64");
  });
  it("writes facts.json and content.json into a new folder, no network", async () => {
    const dir0 = root();
    const seen: string[] = [];
    const r = await runFacts({
      number: 64,
      root: dir0,
      index,
      fetchImpl: fakeLeetCode("minimum-path-sum", seen),
      now: () => new Date("2026-12-05T00:00:00Z"),
    });
    expect(r.dir).toBe(path.join(dir0, "src", "demos", "minimumPathSum64"));
    const facts = JSON.parse(readFileSync(r.factsFile, "utf8"));
    expect(facts.slug).toBe("minimum-path-sum");
    expect(facts.url).toBe("https://leetcode.com/problems/minimum-path-sum/");
    expect(facts.examples.length).toBeGreaterThan(0);
    expect(facts).not.toHaveProperty("statement");
    const content = JSON.parse(readFileSync(r.contentFile!, "utf8"));
    expect(content.number).toBe(64);
    expect(content.statement.length).toBeGreaterThan(0);
    expect(seen).toEqual(["minimum-path-sum", "minimum-path-sum"]);
  });
  it("refuses a folder that already holds a built problem", async () => {
    const dir0 = root();
    const dir = path.join(dir0, "src", "demos", "minimumPathSum64");
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "index.ts"), "");
    await expect(
      runFacts({ number: 64, root: dir0, index, fetchImpl: fakeLeetCode("minimum-path-sum") }),
    ).rejects.toThrow("new problems only");
    expect(existsSync(path.join(dir, "facts.json"))).toBe(false);
  });
  it("stops with needs-facts and writes nothing for an out-of-v1 problem", async () => {
    const dir0 = root();
    await expect(
      runFacts({
        number: 21,
        root: dir0,
        index,
        fetchImpl: fakeLeetCode("merge-two-sorted-lists"),
      }),
    ).rejects.toThrow(NeedsFacts);
    expect(existsSync(path.join(dir0, "src"))).toBe(false);
  });
});
