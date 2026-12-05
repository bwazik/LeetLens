import { describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { loadFolderContent } from "./rows";

const content = (number: number, slug: string) => ({
  number,
  slug,
  difficulty: "medium",
  statement: ["the statement"],
  constraints: ["n >= 1"],
  source: "https://leetcode.com/problems/" + slug + "/",
  fetchedAt: "2026-12-06T00:00:00.000Z",
});

function repo(): string {
  const root = mkdtempSync(path.join(tmpdir(), "rows-"));
  mkdirSync(path.join(root, "src", "demos"), { recursive: true });
  mkdirSync(path.join(root, "src", "problems"), { recursive: true });
  return root;
}

function put(root: string, where: string, folder: string, value: unknown): void {
  const dir = path.join(root, "src", where, folder);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "content.json"), JSON.stringify(value));
}

describe("the content beside a problem", () => {
  it("reads a legacy demo folder", () => {
    const root = repo();
    put(root, "demos", "containerWithMostWater11", content(11, "container-with-most-water"));
    expect(loadFolderContent(root).get(11)?.statement).toEqual(["the statement"]);
  });

  it("reads a problem written as data, so its row is not written half empty", () => {
    const root = repo();
    put(root, "problems", "11-container-with-most-water", content(11, "container-with-most-water"));
    const found = loadFolderContent(root).get(11);
    expect(found?.statement).toEqual(["the statement"]);
    expect(found?.difficulty).toBe("medium");
    expect(found?.file).toBe("src/problems/11-container-with-most-water/content.json");
  });

  it("skips a file that is not the shape a row needs", () => {
    const root = repo();
    put(root, "problems", "11-container-with-most-water", { number: 11 });
    expect(loadFolderContent(root).size).toBe(0);
  });
});
