// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { buildPlan } from "./two-pointers";
import Player from "../../player/Player";

/** Built here, not at import: nothing measures a run until a test asks. */
const plan = buildPlan();

describe("167 two sum II plan", () => {
  it("computes the expected answer", () => {
    expect(plan.result).toBe("[4, 5]");
  });

  it("still works on the other LeetCode examples", () => {
    expect(buildPlan([2, 7, 11, 15], 9).result).toBe("[1, 2]");
    expect(buildPlan([2, 3, 4], 6).result).toBe("[1, 3]");
    expect(buildPlan([-1, 0], -1).result).toBe("[1, 2]");
    expect(buildPlan([1, 2, 3, 9], 100).result).toBe("[]");
  });

  it("keeps the beats few and big: 5 to 16 steps", () => {
    expect(plan.steps.length).toBeGreaterThanOrEqual(5);
    expect(plan.steps.length).toBeLessThanOrEqual(16);
  });

  it("moves one pointer per step and never both", () => {
    for (let i = 1; i < plan.steps.length; i++) {
      const prev = plan.steps[i - 1];
      const now = plan.steps[i];
      const l = now.vars.l;
      const r = now.vars.r;
      const pl = prev.vars.l;
      const pr = prev.vars.r;
      expect(l.t).toBe("num");
      expect(r.t).toBe("num");
      if (l.t !== "num" || r.t !== "num" || pl.t !== "num" || pr.t !== "num") return;
      const movedL = l.v !== pl.v;
      const movedR = r.v !== pr.v;
      expect(movedL && movedR, `step ${now.i} moved both pointers`).toBe(false);
      expect(l.v).toBeLessThan(r.v);
    }
  });

  it("shows a sum that matches the two cells the pointers sit on", () => {
    for (const step of plan.steps) {
      const numbers = step.vars.numbers;
      const l = step.vars.l;
      const r = step.vars.r;
      const sum = step.vars.sum;
      if (numbers.t !== "arr" || l.t !== "num" || r.t !== "num" || sum.t !== "num") return;
      if (step.marker !== "compare" && step.marker !== "found") continue;
      const a = numbers.items[l.v];
      const b = numbers.items[r.v];
      if (a.t !== "num" || b.t !== "num") return;
      expect(sum.v).toBe(a.v + b.v);
    }
  });

  it("points both pointer labels at real cells in every step", () => {
    for (const step of plan.steps) {
      const numbers = step.vars.numbers;
      const l = step.vars.l;
      const r = step.vars.r;
      if (numbers.t !== "arr" || l.t !== "num" || r.t !== "num") return;
      expect(l.v).toBeGreaterThanOrEqual(0);
      expect(r.v).toBeLessThan(numbers.items.length);
    }
  });

  it("keeps the displayed source in step with the executed one", () => {
    const display = plan.display;
    expect(display).toBeDefined();
    if (!display) return;
    const markers = display.code
      .map((line) => line.match(/@js:(\d+)/))
      .filter((match): match is RegExpMatchArray => match !== null)
      .map((match) => Number(match[1]));
    for (const step of plan.steps) expect(markers).toContain(step.line);
  });

  it("fills every note placeholder and gives every view a value", () => {
    for (const step of plan.steps) {
      expect(step.note).not.toContain("{");
      for (const view of plan.views) {
        expect(step.vars[view.source], `${view.id} missing at step ${step.i}`).toBeDefined();
      }
    }
  });

  it("draws both pointer labels on the array", () => {
    const { container } = render(<Player plan={plan} />);
    const labels = Array.from(container.querySelectorAll(".pointer__label")).map(
      (el) => el.textContent ?? "",
    );
    expect(labels).toHaveLength(2);
    expect(labels[0]).toContain("l");
    expect(labels[1]).toContain("r");
  });

  it("serializes to JSON", () => {
    expect(JSON.parse(JSON.stringify(plan)).steps.length).toBe(plan.steps.length);
  });
});
