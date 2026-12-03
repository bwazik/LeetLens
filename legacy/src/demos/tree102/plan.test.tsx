// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { approach, buildPlan } from ".";
import { MAX_NODES } from "./input";
import Player from "../../player/Player";

/** Built here, not at import: nothing measures a run until a test asks. */
const plan = buildPlan();

describe("102 level order plan", () => {
  it("computes the expected answer", () => {
    expect(plan.result).toBe("[[3], [9, 20], [15, 7]]");
  });

  it("still works on the other LeetCode examples", () => {
    expect(buildPlan([1, 2, 3]).result).toBe("[[1], [2, 3]]");
    expect(buildPlan([1]).result).toBe("[[1]]");
    expect(buildPlan([1, null, 2, 3]).result).toBe("[[1], [2], [3]]");
  });

  it("keeps the beats few and big: 5 to 16 steps", () => {
    expect(plan.steps.length).toBeGreaterThanOrEqual(5);
    expect(plan.steps.length).toBeLessThanOrEqual(16);
  });

  it("pushes each node at most once and visits every node", () => {
    const last = plan.steps[plan.steps.length - 1];
    const status = last.vars.status;
    if (status.t !== "arr") throw new Error("status missing");
    expect(status.items.every((item) => item.t === "str" && item.v === "visited")).toBe(true);
    expect(status.items).toHaveLength(5);
  });

  it("never queues a node twice", () => {
    for (const step of plan.steps) {
      const queue = step.vars.queue;
      if (queue.t !== "arr") return;
      const values = queue.items.map((item) => (item.t === "num" ? item.v : -1));
      expect(new Set(values).size).toBe(values.length);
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

  it("rejects malformed tree input with a readable message", () => {
    const build = (raw: string) => approach.build({ tree: raw });
    expect(() => build("")).toThrow(/Type a tree/);
    expect(() => build("1, x")).toThrow(/not a whole number/);
    expect(() => build("null, 1")).toThrow(/cannot be null/);
    expect(() => build("1, null, 2, 3")).not.toThrow();
    expect(() => build("1, null, null, 2")).toThrow(/no parent/);
    const many = Array.from({ length: MAX_NODES + 1 }, (_, i) => String(i + 1)).join(", ");
    expect(() => build(many)).toThrow(/limit is 15/);
  });

  it("draws one node per value, none of them on top of another", () => {
    const { container } = render(<Player plan={plan} />);
    const nodes = Array.from(container.querySelectorAll(".tree-node")) as HTMLElement[];
    expect(nodes).toHaveLength(5);
    const spots = nodes.map((node) => node.style.left + "|" + node.style.top);
    expect(new Set(spots).size).toBe(spots.length);
    // The root sits above its children.
    const tops = nodes.map((node) => Number.parseInt(node.style.top, 10));
    expect(tops[0]).toBeLessThan(tops[1]);
  });

  it("labels the queue ends and marks the front", () => {
    const { container } = render(<Player plan={plan} />);
    const ends = Array.from(container.querySelectorAll(".queue__end")).map((el) => el.textContent);
    expect(ends).toEqual(["front", "back"]);
    expect(container.querySelectorAll(".queue__item--front")).toHaveLength(1);
  });

  it("serializes to JSON", () => {
    expect(JSON.parse(JSON.stringify(plan)).steps.length).toBe(plan.steps.length);
  });
});
