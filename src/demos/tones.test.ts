import { describe, expect, it } from "vitest";
import { PROBLEMS } from ".";
import { initialValues } from "../lib/demo";
import { TONES, toneProblems } from "../lib/plan";
import { readFileSync } from "node:fs";
import path from "node:path";

describe("tones", () => {
  for (const problem of PROBLEMS) {
    for (const approach of problem.approaches) {
      it(`${problem.id} · ${approach.id}: every tone is in TONES or empty`, () => {
        const plan = approach.build(initialValues(problem));
        expect(toneProblems(plan)).toEqual([]);
      });
    }
  }

  it("names a stray tone, once, with where it first appears", () => {
    const plan = {
      views: [{ kind: "array" as const, id: "cells", label: "c", source: "a", tonesSource: "t" }],
      steps: [
        {
          i: 0,
          line: 1,
          marker: "m",
          note: "n",
          vars: { t: { t: "arr" as const, items: [{ t: "str" as const, v: "" }] } },
        },
        {
          i: 1,
          line: 1,
          marker: "m",
          note: "n",
          vars: {
            t: {
              t: "arr" as const,
              items: [
                { t: "str" as const, v: "now" },
                { t: "str" as const, v: "now" },
              ],
            },
          },
        },
      ],
    };
    // @ts-expect-error a hand-built plan with only what the check reads
    const problems = toneProblems(plan);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('"now"');
    expect(problems[0]).toContain("beat 1");
  });

  it("has a .cell--<tone> rule in views.css for every tone", () => {
    const css = readFileSync(path.join(__dirname, "..", "styles", "views.css"), "utf8");
    for (const tone of TONES) expect(css, tone).toContain(".cell--" + tone);
  });
});
