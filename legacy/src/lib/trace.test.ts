import { describe, expect, it } from "vitest";
import { renderValue, runProgram, toItems, toNodes, type RunOptions } from "./trace";

const SOURCE = `function total(xs) {
  let sum = 0;
  // @step start
  for (const x of xs) {
    sum = sum + x;
    // @step add
  }
  // @step done
  return sum;
}`;

function run(overrides: Partial<RunOptions> = {}) {
  return runProgram({
    title: "total",
    input: "1,2",
    source: SOURCE,
    entry: "total",
    args: [[1, 2]],
    watch: ["sum", "x"],
    notes: { start: "start with sum = {sum}", add: "add {x}: sum = {sum}", done: "done: {sum}" },
    ...overrides,
  });
}

describe("runProgram", () => {
  it("shows the source without the marker lines", () => {
    const { display, trace } = run();
    expect(display.some((line) => line.includes("@step"))).toBe(false);
    expect(trace.code).toEqual(display);
    expect(display).toHaveLength(SOURCE.split("\n").length - 3);
  });

  it("derives every beat's line from the statement above its marker", () => {
    const { trace } = run();
    expect(trace.steps.map((step) => step.marker)).toEqual(["start", "add", "add", "done"]);
    // Line numbers are in displayed coordinates, so they skip the marker lines.
    expect(trace.steps.map((step) => step.line)).toEqual([2, 4, 4, 3]);
    for (const step of trace.steps) {
      expect(step.note).not.toContain("{");
    }
  });

  it("fills each note from the variables captured at that beat", () => {
    const { trace } = run();
    expect(trace.steps.map((step) => step.note)).toEqual([
      "start with sum = 0",
      "add 1: sum = 1",
      "add 2: sum = 3",
      "done: 3",
    ]);
  });

  it("records a watched name that is not in scope yet as undefined, and keeps going", () => {
    const { trace } = runProgram({
      title: "later",
      input: "a",
      source: `function shout(s) {
  // @step before
  const loud = s + "!";
  // @step after
  return loud;
}`,
      entry: "shout",
      args: ["a"],
      watch: ["loud"],
      notes: { before: "not yet: {loud}", after: "now: {loud}" },
    });
    expect(trace.steps[0].vars.loud).toEqual({ t: "undef" });
    expect(trace.steps[1].vars.loud).toEqual({ t: "str", v: "a!" });
    expect(trace.meta.result).toBe("a!");
  });

  it("records the value the entry function returned", () => {
    expect(run().trace.meta.result).toBe("3");
  });

  it("fails loudly when the entry function is not declared in the source", () => {
    expect(() => run({ entry: "missing" })).toThrow(/missing/);
  });
});

describe("derived watch values", () => {
  const FLAT = `function walk(xs) {
  let seen = 0;
  // @step start
  for (const x of xs) {
    seen = seen + 1;
    // @step add
  }
  // @step done
  return seen;
}`;

  it("keeps a context array whole when the expression hands back the same object", () => {
    // A tree demo watches the flat arrays it draws, straight from context. The
    // same array comes back at every beat, so adopting it must not empty it.
    const nums = [1, 2, 3];
    const { trace } = runProgram({
      title: "walk",
      input: "1,2,3",
      source: FLAT,
      entry: "walk",
      args: [[1, 2, 3]],
      watch: ["seen", { name: "nums", expr: "nums" }],
      notes: { start: "start", add: "add", done: "done" },
      context: { nums },
    });
    expect(nums).toEqual([1, 2, 3]);
    const lengths = trace.steps.map((step) => {
      const value = step.vars.nums;
      return value.t === "arr" ? value.items.length : -1;
    });
    expect(lengths).toEqual([3, 3, 3, 3, 3]);
    const ids = trace.steps.map((step) => (step.vars.nums.t === "arr" ? step.vars.nums.id : ""));
    expect(new Set(ids).size).toBe(1);
  });

  it("keeps one id for a derived array rebuilt each beat", () => {
    const { trace } = runProgram({
      title: "walk",
      input: "1,2,3",
      source: FLAT,
      entry: "walk",
      args: [[1, 2, 3]],
      watch: ["seen", { name: "left", expr: "[seen, 9]" }],
      notes: { start: "start", add: "add", done: "done" },
    });
    const ids = trace.steps.map((step) => (step.vars.left.t === "arr" ? step.vars.left.id : ""));
    expect(new Set(ids).size).toBe(1);
    const first = trace.steps[1].vars.left;
    expect(first.t === "arr" && first.items.map((item) => renderValue(item))).toEqual(["1", "9"]);
  });
});

describe("where a container's id comes from", () => {
  const GRID = `function walk(size) {
  // @step start
  return size;
}`;

  const walk = (watch: RunOptions["watch"], context: RunOptions["context"]) =>
    runProgram({
      title: "walk",
      input: "2",
      source: GRID,
      entry: "walk",
      args: [1],
      watch,
      notes: { start: "start" },
      context,
    });

  it("is the slot the value was pushed into, at every depth", () => {
    const { trace } = walk(["board"], { board: [[1, 2], [3]] });
    const board = trace.steps[0].vars.board;
    expect(board.t === "arr" && board.id).toBe("board");
    if (board.t !== "arr") return;
    expect(board.items.map((item) => (item.t === "arr" ? item.id : ""))).toEqual([
      "board.0",
      "board.1",
    ]);
  });

  it("gives two slots different ids even when the two values are equal", () => {
    const { trace } = walk(["left", "right"], { left: [1], right: [1] });
    const { left, right } = trace.steps[0].vars;
    expect(left.t === "arr" && left.id).toBe("left");
    expect(right.t === "arr" && right.id).toBe("right");
  });

  it("is the same on every run, so a stored trace can be compared", () => {
    const once = walk(["board"], { board: [[1], [2]] }).trace;
    const twice = walk(["board"], { board: [[1], [2]] }).trace;
    expect(JSON.stringify(once.steps)).toBe(JSON.stringify(twice.steps));
  });
});

describe("what gives an item its identity", () => {
  const arr = (items: Array<{ t: "str"; v: string }>, id = "queue") =>
    ({ t: "arr", id, items }) as const;

  it("is the slot by default, so a shift renames every cell after it", () => {
    const before = toItems(
      arr([
        { t: "str", v: "a" },
        { t: "str", v: "b" },
      ]),
    );
    const after = toItems(arr([{ t: "str", v: "b" }]));
    expect(before.map((item) => item.id)).toEqual(["queue:0", "queue:1"]);
    expect(after.map((item) => item.id)).toEqual(["queue:0"]);
  });

  it("is the value when the view says so, so a shift keeps the ids with the items", () => {
    const before = toItems(
      arr([
        { t: "str", v: "a" },
        { t: "str", v: "b" },
      ]),
      "value",
    );
    const after = toItems(arr([{ t: "str", v: "b" }]), "value");
    expect(before.map((item) => item.id)).toEqual(["queue:v:a", "queue:v:b"]);
    expect(after.map((item) => item.id)).toEqual(["queue:v:b"]);
  });
});

describe("the node protocol", () => {
  it("turns a set into nodes named after their members", () => {
    const nodes = toNodes({
      t: "set",
      id: "seen",
      items: [
        { t: "str", v: "c" },
        { t: "num", v: 2 },
      ],
    });
    expect(nodes).toEqual([
      { id: "seen:v:c", label: "c", state: undefined },
      { id: "seen:v:2", label: "2", state: undefined },
    ]);
  });

  it("turns a map into nodes named after their keys, with the value as the detail", () => {
    const nodes = toNodes({
      t: "map",
      id: "memo",
      entries: [
        [
          { t: "str", v: "a" },
          { t: "num", v: 1 },
        ],
        [
          { t: "str", v: "b" },
          { t: "num", v: 2 },
        ],
      ],
    });
    expect(nodes).toEqual([
      { id: "memo:k:a", label: "a", detail: "1", state: undefined },
      { id: "memo:k:b", label: "b", detail: "2", state: undefined },
    ]);
  });

  it("takes a per-node state from a parallel array", () => {
    const nodes = toNodes(
      { t: "set", id: "seen", items: [{ t: "str", v: "c" }] },
      { t: "arr", id: "states", items: [{ t: "str", v: "hit" }] },
    );
    expect(nodes[0].state).toBe("hit");
  });
});
