/** The screen's source holds no key and never reaches into the server's code. */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const DIR = path.join(process.cwd(), "src", "generate");
const sources = readdirSync(DIR).filter((n) => /\.tsx?$/.test(n) && !/\.test\./.test(n));

describe("generate screen source", () => {
  it("has files to check", () => expect(sources.length).toBeGreaterThan(1));
  for (const name of sources) {
    it(name + " has no environment, key or scripts import", () => {
      const text = readFileSync(path.join(DIR, name), "utf8");
      expect(text).not.toMatch(/process\.env/);
      expect(text).not.toMatch(/import\.meta\.env\.[A-Z_]*(KEY|TOKEN|SECRET)/i);
      expect(text).not.toMatch(/API_KEY|apiKey|authorization/i);
      expect(text).not.toMatch(/from\s+["'](\.\.\/)+scripts\//);
    });
  }
});
