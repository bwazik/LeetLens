import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { NeedsFacts } from "./codec";
import { runFacts } from "./facts-cli";
import { factsFromPaste, type Paste } from "./manual";
import { loadIndex } from "./slugs";

const q = JSON.parse(
  readFileSync(path.join(__dirname, "fixtures", "minimum-path-sum.json"), "utf8"),
);
const paste: Paste = {
  number: 64,
  title: q.title,
  difficulty: q.difficulty,
  metaData: q.metaData,
  exampleTestcases: q.exampleTestcases,
  content: q.content,
};
const index = loadIndex();

describe("owner paste", () => {
  it("builds the same facts as the fetch, marked manual", () => {
    const facts = factsFromPaste(paste, index, "t");
    expect(facts.source).toBe("manual");
    expect(facts.slug).toBe("minimum-path-sum");
    expect(facts.signature.name).toBe("minPathSum");
    expect(facts.examples.length).toBeGreaterThan(0);
  });
  for (const part of ["metaData", "exampleTestcases", "content", "title"] as const) {
    it("stops with needs-facts when " + part + " is missing", () => {
      expect(() => factsFromPaste({ ...paste, [part]: "  " }, index, "t")).toThrow(NeedsFacts);
    });
  }
  it("writes facts.json from a paste without any network", async () => {
    const root = mkdtempSync(path.join(os.tmpdir(), "paste-"));
    const noNet = (() => {
      throw new Error("network used");
    }) as unknown as typeof fetch;
    const r = await runFacts({ number: 64, root, paste, fetchImpl: noNet });
    expect(JSON.parse(readFileSync(r.factsFile, "utf8")).source).toBe("manual");
    expect(r.contentFile).toBeNull();
  });
  it("writes nothing when the paste is incomplete", async () => {
    const root = mkdtempSync(path.join(os.tmpdir(), "paste-"));
    await expect(runFacts({ number: 64, root, paste: { number: 64 } })).rejects.toThrow(NeedsFacts);
    expect(existsSync(path.join(root, "src"))).toBe(false);
  });
});
