import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PROBLEMS } from ".";
import { initialValues } from "../lib/demo";

/**
 * The C# panel is display-only, so nothing else would notice an edit to it. This
 * pins each approach's listing against a stored copy, line by line: a changed
 * character fails with the approach and the line, which is the whole point of
 * the panel being a mirror of the measured run.
 *
 * Regenerate on purpose, after reading the diff:
 *   UPDATE_GOLDEN=1 npx vitest run src/demos/display.test.ts
 */
const DIR = join(process.cwd(), "src", "demos", "__golden__");

const CASES = PROBLEMS.flatMap((problem) =>
  problem.approaches.map((approach) => ({
    name: `${problem.id} · ${approach.id}`,
    file: `${problem.id}.${approach.id}.display.txt`,
    plan: approach.build(initialValues(problem)),
  })),
);

describe("the displayed C# listing", () => {
  for (const item of CASES) {
    it(`${item.name}: is the stored listing, line for line`, () => {
      const code = item.plan.display ? item.plan.display.code : item.plan.code;
      const path = join(DIR, item.file);
      if (process.env.UPDATE_GOLDEN === "1" || !existsSync(path)) {
        writeFileSync(path, code.join("\n") + "\n");
      }
      const stored = readFileSync(path, "utf8").replace(/\n$/, "").split("\n");
      expect(code.length, `${item.name}: ${code.length} lines, stored ${stored.length}`).toBe(
        stored.length,
      );
      code.forEach((line, index) => {
        expect(line, `${item.name}, line ${index + 1}`).toBe(stored[index]);
      });
    });
  }
});
