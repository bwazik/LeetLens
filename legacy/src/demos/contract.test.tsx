// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Player from "../player/Player";
import { PROBLEMS } from ".";
import { initialValues } from "../lib/demo";

/**
 * What every plan has to hold, whatever problem it draws and however many
 * approaches that problem has. These are the rules the renderer relies on, so
 * they are checked over the real registry instead of one demo at a time.
 */
const PLANS = PROBLEMS.flatMap((problem) =>
  problem.approaches.map((approach) => ({
    name: `${problem.id} · ${approach.id}`,
    plan: approach.build(initialValues(problem)),
  })),
);

/** Every line of the shown listing that claims to mirror an executed line. */
function mirroredLines(plan: (typeof PLANS)[number]["plan"]): number[] {
  const code = plan.display ? plan.display.code : plan.code;
  return code
    .map((line) => line.match(/@js:(\d+)/))
    .filter((match): match is RegExpMatchArray => match !== null)
    .map((match) => Number(match[1]));
}

describe("every plan", () => {
  for (const { name, plan } of PLANS) {
    it(`${name}: places one canvas and at most two rail panels`, () => {
      const layout = plan.layout;
      expect(layout).toBeDefined();
      if (!layout) return;
      const ids = new Set(plan.views.map((view) => view.id));
      expect(ids.has(layout.canvas)).toBe(true);
      const panels = layout.panels ?? [];
      expect(panels.length).toBeLessThanOrEqual(2);
      expect(new Set(panels.map((panel) => panel.id)).size).toBe(panels.length);
      const placed = new Set<string>();
      for (const panel of panels) {
        expect(panel.views.length).toBeGreaterThan(0);
        for (const id of panel.views) {
          expect(ids.has(id)).toBe(true);
          expect(placed.has(id)).toBe(false);
          placed.add(id);
        }
      }
      expect(placed.has(layout.canvas)).toBe(false);
      // Nothing declared is left unplaced: an unused view is not drawn.
      expect(placed.size + 1).toBe(ids.size);
    });

    it(`${name}: keeps the beats few and big, 5 to 16 for its own input`, () => {
      expect(plan.steps.length).toBeGreaterThanOrEqual(5);
      expect(plan.steps.length).toBeLessThanOrEqual(16);
    });

    it(`${name}: fills every note and gives every view a value at every step`, () => {
      for (const step of plan.steps) {
        expect(step.note, `step ${step.i}`).not.toContain("{");
        expect(step.note.length, `step ${step.i}`).toBeGreaterThan(0);
        for (const view of plan.views) {
          expect(step.vars[view.source], `${view.id} missing at step ${step.i}`).toBeDefined();
        }
      }
    });

    it(`${name}: points every step at a line the shown listing mirrors`, () => {
      const markers = mirroredLines(plan);
      for (const step of plan.steps) expect(markers, step.marker).toContain(step.line);
    });

    it(`${name}: highlights exactly one shown line at every step`, () => {
      const code = plan.display ? plan.display.code : plan.code;
      for (const step of plan.steps) {
        const active = code.filter((line, index) => {
          const match = line.match(/@js:(\d+)/);
          return (match ? Number(match[1]) : index + 1) === step.line;
        });
        expect(active.length, `${step.marker} at step ${step.i}`).toBe(1);
      }
    });

    it(`${name}: draws the canvas above the rail, and nothing else`, () => {
      const { container } = render(<Player plan={plan} />);
      const canvas = screen.getByTestId("canvas");
      const rail = screen.getByTestId("rail");
      expect(canvas).toBeTruthy();
      expect(rail).toBeTruthy();
      expect(container.querySelectorAll(".rail__panel").length).toBe(
        plan.layout?.panels?.length ?? 0,
      );
      const order = canvas.compareDocumentPosition(rail);
      expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it(`${name}: serializes to JSON without losing steps`, () => {
      expect(JSON.parse(JSON.stringify(plan)).steps.length).toBe(plan.steps.length);
    });
  }

  it("keeps both 394 stack wells on screen while they are still empty", () => {
    const stackPlan = PLANS.find((item) => item.name === "decode-string-394 · stack")?.plan;
    expect(stackPlan).toBeDefined();
    if (!stackPlan) return;
    const { container } = render(<Player plan={stackPlan} />);
    const wells = Array.from(container.querySelectorAll(".stack")) as HTMLElement[];
    expect(wells).toHaveLength(2);
    for (const well of wells) {
      expect(well.className).toContain("stack--empty");
      expect(well.querySelector(".stack__empty")?.textContent).toBe("empty");
    }
  });
});
