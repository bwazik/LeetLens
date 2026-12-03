import { describe, expect, it } from "vitest";
import { buildPlan } from ".";
import { NOTES, SOURCE, WATCH } from "./source";

/** Built here, not at import: nothing measures a run until a test asks. */
const plan = buildPlan();

describe("102 trace shape", () => {
  it("shows exactly the source that ran, with only the marker lines removed", () => {
    const shown = SOURCE.split("\n").filter((line) => !/^\s*\/\/\s*@step\s+/.test(line));
    expect(plan.code).toEqual(shown);
    expect(plan.code.some((line) => line.includes("@step"))).toBe(false);
  });

  it("derives every beat line from the text, landing on the statement that ran", () => {
    const statementOf: Record<string, string> = {
      "push-root": "let level = [];",
      pop: "level.push(node.value);",
      "push-children": "if (node.right) queue.push(node.right);",
      "close-level": "remaining = queue.length;",
      done: "while (queue.length > 0) {",
    };
    for (const step of plan.steps) {
      expect(plan.code[step.line - 1].trim(), step.marker).toBe(statementOf[step.marker]);
    }
  });

  it("marks the status of every node from node identity, not from its value", () => {
    expect(WATCH.some((entry) => typeof entry !== "string")).toBe(true);
    const statusAt = (index: number) => {
      const value = plan.steps[index].vars.status;
      return value.t === "arr" ? value.items.map((item) => (item.t === "str" ? item.v : "")) : [];
    };
    expect(statusAt(0)).toEqual(["queued", "unvisited", "unvisited", "unvisited", "unvisited"]);
    expect(statusAt(1)).toEqual(["current", "unvisited", "unvisited", "unvisited", "unvisited"]);
    expect(statusAt(2)).toEqual(["visited", "queued", "queued", "unvisited", "unvisited"]);
    expect(statusAt(3)).toEqual(["visited", "queued", "queued", "unvisited", "unvisited"]);
    expect(statusAt(11)).toEqual(["visited", "visited", "visited", "visited", "visited"]);
  });

  it("keeps the queue and its ids in step, and the level array as the algorithm left it", () => {
    const queueAt = (index: number) => {
      const value = plan.steps[index].vars.queue;
      return value.t === "arr" ? value.items.map((item) => (item.t === "num" ? item.v : "")) : [];
    };
    expect(queueAt(0)).toEqual([3]);
    expect(queueAt(2)).toEqual([9, 20]);
    expect(queueAt(3)).toEqual([9, 20]);
    expect(plan.steps[0].vars.queueIds).toEqual({
      t: "arr",
      id: expect.any(String),
      items: [{ t: "str", v: "n0" }],
    });
  });

  it("keeps the notes byte-identical to the ones it replaced", () => {
    expect(NOTES.pop).toBe("Pop {popped} from the front: level = {level}.");
    expect(plan.steps[2].note).toBe("3 has children [9, 20]: push them at the back.");
    expect(plan.steps[3].note).toBe("Level done: [3]. Queue now holds 2.");
    expect(plan.steps[11].note).toBe("Done: [[3], [9, 20], [15, 7]].");
  });

  it("still draws a single node and a deeper tree", () => {
    expect(buildPlan([1]).result).toBe("[[1]]");
    expect(buildPlan([1, 2, 3, 4]).result).toBe("[[1], [2, 3], [4]]");
  });
});
