// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Player from "./Player";
import { KeyboardModeContext } from "../components/problem/KeyboardMode";
import { RailSplitContext } from "../components/problem/RailSplit";
import { buildPlan } from "../../scripts/seed/fixtures/twoSum167/two-pointers";

const plan = buildPlan();
const total = plan.steps.length;
const counter = (n: number) => new RegExp(String(n) + "\\s*/\\s*" + String(total));

describe("Player", () => {
  it("opens on step one and advances with Next", () => {
    render(<Player plan={plan} />);
    expect(screen.getByTestId("counter").textContent).toMatch(counter(1));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByTestId("counter").textContent).toMatch(counter(2));
    expect(screen.getByTestId("note").textContent.length).toBeGreaterThan(0);
  });

  it("steps with the arrow keys", () => {
    render(<Player plan={plan} />);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByTestId("counter").textContent).toMatch(counter(3));
    expect(screen.getByTestId("counter").textContent).toMatch(counter(3));
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByTestId("counter").textContent).toMatch(counter(2));
  });

  it("jumps with the scrubber and lands on the requested step", () => {
    render(<Player plan={plan} />);
    const scrub = screen.getByTestId("scrub") as HTMLInputElement;
    fireEvent.change(scrub, { target: { value: "7" } });
    expect(screen.getByTestId("counter").textContent).toMatch(counter(8));
    expect(screen.getByTestId("note").textContent.length).toBeGreaterThan(10);
  });

  it("draws every view declared by the plan", () => {
    render(<Player plan={plan} />);
    for (const view of plan.views) {
      if (view.kind === "stack") expect(screen.getByTestId("stack-" + view.id)).toBeTruthy();
      else expect(screen.getAllByText(view.label).length).toBeGreaterThan(0);
    }
  });

  it("shows the empty state when a plan has no steps", () => {
    render(<Player plan={{ ...plan, steps: [] }} />);
    expect(screen.getByText("This plan has no steps")).toBeTruthy();
  });

  it("swaps the controls for the shortcut strip in keyboard mode, and the keys still step", () => {
    render(
      <KeyboardModeContext.Provider value={{ keys: true, toggle: () => {} }}>
        <Player plan={plan} />
      </KeyboardModeContext.Provider>,
    );
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    expect(screen.queryByTestId("scrub")).toBeNull();
    const strip = screen.getByTestId("keys");
    expect(strip.textContent).toContain("previous / next step");
    expect(strip.textContent).toContain("play / pause");
    expect(strip.textContent).toContain("reset");
    expect(strip.textContent).toContain("leave keyboard mode");
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByTestId("counter").textContent).toMatch(counter(2));
    fireEvent.keyDown(window, { key: "r" });
    expect(screen.getByTestId("counter").textContent).toMatch(counter(1));
  });

  it("keeps the controls outside keyboard mode", () => {
    render(
      <KeyboardModeContext.Provider value={{ keys: false, toggle: () => {} }}>
        <Player plan={plan} />
      </KeyboardModeContext.Provider>,
    );
    expect(screen.getByRole("button", { name: "Next" })).toBeTruthy();
    expect(screen.queryByTestId("keys")).toBeNull();
  });

  it("puts a divider between the two stacked rail panels and writes the dragged share", () => {
    const calls: Array<number | null> = [];
    const { container } = render(
      <RailSplitContext.Provider value={{ split: 0.3, setSplit: (n) => calls.push(n) }}>
        <Player plan={plan} />
      </RailSplitContext.Provider>,
    );
    const rail = container.querySelector('[data-testid="rail"]') as HTMLElement;
    const panels = rail.querySelectorAll(".rail__panel");
    if (panels.length === 2) {
      expect(screen.getByTestId("rail-divider")).toBeTruthy();
      expect(rail.style.getPropertyValue("--rail-a")).toBe("30");
      expect(rail.style.getPropertyValue("--rail-b")).toBe("70");
      fireEvent.doubleClick(screen.getByTestId("rail-divider"));
      expect(calls.at(-1)).toBeNull();
    } else {
      expect(screen.queryByTestId("rail-divider")).toBeNull();
    }
  });
});
