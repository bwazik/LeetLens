import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The registry and the folders, read as text.
 *
 * This file does not import the registry on purpose: if a delete or a hand edit
 * removes a folder and leaves its import behind, importing would fail with a
 * module error that names neither. Reading the text says which folder is gone.
 */
const DEMOS = join(process.cwd(), "src", "demos");
const INDEX = readFileSync(join(DEMOS, "index.ts"), "utf8");

const imported = [...INDEX.matchAll(/^import \{ demo as \w+ \} from "\.\/(\w+)";$/gm)].map(
  (match) => match[1] ?? "",
);
const folders = readdirSync(DEMOS).filter(
  (entry) => entry !== "__golden__" && statSync(join(DEMOS, entry)).isDirectory(),
);
const patternIds = [
  ...readFileSync(join(DEMOS, "patterns.ts"), "utf8").matchAll(/problems:\s*\[([^\]]*)\]/g),
].flatMap((match) => [...(match[1] ?? "").matchAll(/"([^"]+)"/g)].map((found) => found[1] ?? ""));

describe("the registry and the folders on disk", () => {
  it("imports a folder that is there, for every import it carries", () => {
    for (const folder of imported) {
      expect(
        folders,
        `src/demos/index.ts imports ./${folder}, but src/demos/${folder} does not exist`,
      ).toContain(folder);
    }
  });

  it("imports every folder that is there", () => {
    for (const folder of folders) {
      expect(
        imported,
        `src/demos/${folder} exists, but src/demos/index.ts does not import it`,
      ).toContain(folder);
    }
  });

  it("names no problem in a pattern that the registry does not hold", () => {
    const ids = imported.map((folder) => {
      const text = readFileSync(join(DEMOS, folder, "index.ts"), "utf8");
      return /\bid:\s*"([^"]+)"/.exec(text)?.[1] ?? folder;
    });
    // Problems written as data: the id is the slug and the number, as specToDemo makes it.
    const data = join(process.cwd(), "src", "problems");
    for (const entry of readdirSync(data).filter((e) => statSync(join(data, e)).isDirectory())) {
      const facts = JSON.parse(readFileSync(join(data, entry, "facts.json"), "utf8")) as {
        slug: string;
        number: number;
      };
      ids.push(facts.slug + "-" + String(facts.number));
    }
    for (const id of patternIds) {
      expect(
        ids,
        `src/demos/patterns.ts lists ${id}, but no folder in the registry holds it`,
      ).toContain(id);
    }
  });
});

/**
 * Problems written as data live in src/problems/<number>-<slug>/ (facts.json and
 * spec.json) and are listed in src/problems/index.generated.ts. Read as text, like
 * the legacy registry: a folder with no entry, or an entry with no folder, is named.
 */
describe("the problems written as data and their index", () => {
  const ROOT = join(process.cwd(), "src", "problems");
  const generated = readFileSync(join(ROOT, "index.generated.ts"), "utf8");
  const listed = [...generated.matchAll(/from "\.\/([^"/]+)\/(?:facts|spec)\.json"/g)].map(
    (match) => match[1] ?? "",
  );
  const onDisk = readdirSync(ROOT).filter((entry) => statSync(join(ROOT, entry)).isDirectory());

  it("holds facts.json and spec.json in every folder", () => {
    for (const folder of onDisk) {
      for (const file of ["facts.json", "spec.json"])
        expect(readdirSync(join(ROOT, folder)), `src/problems/${folder} has no ${file}`).toContain(
          file,
        );
    }
  });

  it("lists every folder that is there, and only those", () => {
    expect([...new Set(listed)].sort()).toEqual([...onDisk].sort());
  });
});
