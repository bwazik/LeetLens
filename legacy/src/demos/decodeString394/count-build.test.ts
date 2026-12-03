import { describe, expect, it } from "vitest";
import { buildPlan, SOURCE } from "./count-build";
import { buildPlan as buildStack } from "./stack";

/** Built here, not at import: nothing measures a run until a test asks. */
const plan = buildPlan();

describe("394 count then build", () => {
  it("computes the expected answer", () => {
    expect(plan.result).toBe("abcabccdcdcdef");
  });

  it("keeps the beats few and big: 5 to 16 steps", () => {
    expect(plan.steps.length).toBeGreaterThanOrEqual(5);
    expect(plan.steps.length).toBeLessThanOrEqual(16);
  });

  it("agrees with the stack approach on every input", () => {
    for (const s of ["2[abc]3[cd]ef", "3[a2[c]]", "abc", "10[a]", "2[2[b]]", "a2[b]c3[d]e"]) {
      expect(buildPlan(s).result, s).toBe(buildStack(s).result);
    }
  });

  it("uses no stack anywhere, and pushes nothing but the buffer sizing", () => {
    expect(SOURCE).not.toMatch(/Stack|\.pop\(/);
    expect(SOURCE.match(/\.push\(/g) ?? []).toHaveLength(1);
  });

  it("counts the size in the first pass and fills it in the second", () => {
    const total = plan.steps.find((step) => step.marker === "count-total")?.vars.total;
    expect(total).toEqual({ t: "num", v: 14 });
    const first = plan.steps.find((step) => step.marker === "build-start");
    expect(first?.vars.buffer).toEqual({
      t: "arr",
      id: expect.any(String),
      items: Array.from({ length: 14 }, () => ({ t: "str", v: "" })),
    });
    const last = plan.steps[plan.steps.length - 1];
    expect(last.vars.result).toEqual({ t: "str", v: "abcabccdcdcdef" });
  });

  it("shows a listing that mirrors the run", () => {
    const display = plan.display;
    expect(display).toBeDefined();
    if (!display) return;
    const markers = display.code
      .map((line) => line.match(/@js:(\d+)/))
      .filter((match): match is RegExpMatchArray => match !== null)
      .map((match) => Number(match[1]));
    for (const step of plan.steps) expect(markers).toContain(step.line);
  });
});
