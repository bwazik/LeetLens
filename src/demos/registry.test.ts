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
    for (const id of patternIds) {
      expect(
        ids,
        `src/demos/patterns.ts lists ${id}, but no folder in the registry holds it`,
      ).toContain(id);
    }
  });
});
