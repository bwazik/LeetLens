// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Player from "./Player";
import { buildPlan } from "../demos/decodeString394/stack";

const plan = buildPlan();

describe("Player", () => {
  it("opens on step one and advances with Next", () => {
    render(<Player plan={plan} />);
    expect(screen.getByTestId("counter").textContent).toMatch(/1\s*\/\s*11/);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByTestId("counter").textContent).toMatch(/2\s*\/\s*11/);
    expect(screen.getByTestId("note").textContent).toContain("curNum");
  });

  it("steps with the arrow keys", () => {
    render(<Player plan={plan} />);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByTestId("counter").textContent).toMatch(/3\s*\/\s*11/);
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByTestId("counter").textContent).toMatch(/2\s*\/\s*11/);
  });

  it("jumps with the scrubber and lands on the requested step", () => {
    render(<Player plan={plan} />);
    const scrub = screen.getByTestId("scrub") as HTMLInputElement;
    fireEvent.change(scrub, { target: { value: "7" } });
    expect(screen.getByTestId("counter").textContent).toMatch(/8\s*\/\s*11/);
    expect(screen.getByTestId("note").textContent.length).toBeGreaterThan(10);
  });

  it("keeps the source panel collapsed until asked, then highlights one line", () => {
    render(<Player plan={plan} />);
    expect(screen.queryAllByTestId("code-active")).toHaveLength(0);
    fireEvent.click(screen.getByTestId("code-toggle"));
    expect(screen.getAllByTestId("code-active")).toHaveLength(1);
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
});
