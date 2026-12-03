import { describe, expect, it } from "vitest";
import { buildPlan, SOURCE, WATCH } from "./stack";

/** Built here, not at import: nothing measures a run until a test asks. */
const plan = buildPlan();

describe("394 decode string plan", () => {
  it("computes the expected answer", () => {
    expect(plan.result).toBe("abcabccdcdcdef");
  });

  it("still works on the other LeetCode examples", () => {
    expect(buildPlan("3[a]2[bc]").result).toBe("aaabcbc");
    expect(buildPlan("3[a2[c]]").result).toBe("accaccacc");
    expect(buildPlan("abc").result).toBe("abc");
  });

  it("keeps the beats few and big: 5 to 16 steps", () => {
    expect(plan.steps.length).toBeGreaterThanOrEqual(5);
    expect(plan.steps.length).toBeLessThanOrEqual(16);
  });

  it("shows exactly the source that ran, with only the marker lines removed", () => {
    const shown = SOURCE.split("\n").filter((line) => !/^\s*\/\/\s*@step\s+/.test(line));
    expect(plan.code).toEqual(shown);
    expect(plan.code.some((line) => line.includes("@step"))).toBe(false);
    expect(plan.code.some((line) => line.includes("__hit"))).toBe(false);
  });

  it("derives every beat line from the text, landing on the statement that ran", () => {
    const statementOf: Record<string, string> = {
      init: "let i = 0;",
      digit: "curNum = curNum * 10 + Number(ch);",
      open: 'curStr = "";',
      letters: 'if (i + 1 < s.length && s[i + 1] >= "a" && s[i + 1] <= "z") {',
      close: "curStr = prev + added;",
      done: "while (i < s.length) {",
    };
    for (const step of plan.steps) {
      expect(plan.code[step.line - 1].trim(), step.marker).toBe(statementOf[step.marker]);
    }
  });

  it("captures the watch list, including names that are not in scope yet", () => {
    expect(WATCH).toContain("curStr");
    const first = plan.steps[0];
    expect(first.vars.pushedNum).toEqual({ t: "undef" });
    expect(first.vars.repeat).toEqual({ t: "undef" });
    const open = plan.steps.find((step) => step.marker === "open");
    expect(open?.vars.pushedNum).toEqual({ t: "num", v: 2 });
  });

  it("keeps the displayed source in step with the executed one", () => {
    const display = plan.display;
    expect(display).toBeDefined();
    if (!display) return;
    const markers = display.code
      .map((line) => line.match(/@js:(\d+)/))
      .filter((match): match is RegExpMatchArray => match !== null)
      .map((match) => Number(match[1]));
    for (const step of plan.steps) {
      expect(markers).toContain(step.line);
    }
  });

  it("points every step at a real line and fills every note placeholder", () => {
    for (const step of plan.steps) {
      expect(step.line).toBeGreaterThanOrEqual(1);
      expect(step.line).toBeLessThanOrEqual(plan.code.length);
      expect(step.note.length).toBeGreaterThan(0);
      expect(step.note).not.toContain("{");
    }
  });

  it("gives every view a value in every step, so no view ever renders undefined", () => {
    for (const view of plan.views) {
      for (const step of plan.steps) {
        expect(step.vars[view.source], `${view.id} missing at step ${step.i}`).toBeDefined();
      }
    }
  });

  it("keeps the same array id across steps, so views can animate instead of remount", () => {
    const ids = new Set(
      plan.steps.map((step) => (step.vars.chars.t === "arr" ? step.vars.chars.id : "")),
    );
    expect(ids.size).toBe(1);
  });

  it("serializes to JSON", () => {
    const round = JSON.parse(JSON.stringify(plan));
    expect(round.steps.length).toBe(plan.steps.length);
  });
});
