import { describe, expect, it } from "vitest";
import type { ViewSpec } from "../plan";
import { Recorder, type Step } from "../trace/values";
import { eventsFor, EVENT_TYPES, plain } from "./events";
import { derivedNotes, inSentence, noteFor, sentence } from "./notes";

function steps(...frames: Record<string, unknown>[]): Step[] {
  const r = new Recorder({ title: "t", code: ["x"], input: "" });
  frames.forEach((vars, i) => r.step(1, "m" + String(i), "", vars));
  return r.finish("").steps;
}
const views: ViewSpec[] = [
  {
    kind: "array",
    id: "height",
    label: "height",
    source: "height",
    pointers: [{ name: "l", indexSource: "l" }],
  },
  { kind: "scalar", id: "best", label: "best", source: "best" },
];
const note = (
  a: Record<string, unknown>,
  b: Record<string, unknown>,
  v: ViewSpec[] = views,
  why?: string,
) => {
  const [p, c] = steps(a, b);
  return noteFor(p, c, v, why);
};

describe("an empty container in a sentence", () => {
  it("reads as empty, never as an empty bracket", () => {
    // "stack [] -> [\")\"]" read as an empty bracket where a value should be, and the
    // model does not write that text: the trace does.
    const empty: unknown[] = [];
    const one = [")"];
    const label = () => "stack";
    const push = sentence({ type: "set", view: "v", from: empty, to: one }, label);
    expect(push).toContain("empty stack");
    expect(push).not.toContain("[]");
    const pop = sentence({ type: "set", view: "v", from: one, to: empty }, label);
    expect(pop).toContain("empty stack");
    expect(pop).not.toContain("[]");
  });
});

describe("derived notes", () => {
  it("says what changed with the model's reason after it", () => {
    expect(
      note(
        { height: [1, 8], l: 0, best: 3 },
        { height: [1, 8], l: 0, best: 8 },
        views,
        "The water level is set by the shorter wall.",
      ),
    ).toBe("best 3 → 8. The water level is set by the shorter wall.");
  });
  it("reports a pointer move once, not also as a change of value", () => {
    const v: ViewSpec[] = [...views, { kind: "scalar", id: "l", label: "l", source: "l" }];
    expect(note({ height: [1, 8], l: 0, best: 3 }, { height: [1, 8], l: 1, best: 3 }, v)).toBe(
      "l moves 0 → 1.",
    );
  });
  it("reports one move when two overlays share a variable", () => {
    const v: ViewSpec[] = [
      {
        kind: "array",
        id: "a",
        label: "a",
        source: "a",
        pointers: [{ name: "day", indexSource: "i" }],
      },
      {
        kind: "array",
        id: "b",
        label: "b",
        source: "b",
        pointers: [{ name: "day", indexSource: "i" }],
      },
    ];
    const [p, c] = steps({ a: [1, 2], b: [3, 4], i: 0 }, { a: [1, 2], b: [3, 4], i: 1 });
    expect(noteFor(p, c, v)).toBe("day moves 0 → 1.");
    expect(noteFor(undefined, p, v)).toBe("Start: day at 0.");
  });
  it("reports one move when two views each clamp the same variable into their own index", () => {
    const v: ViewSpec[] = [
      {
        kind: "array",
        id: "a",
        label: "a",
        source: "a",
        pointers: [{ name: "day", indexSource: "a$i" }],
      },
      {
        kind: "array",
        id: "b",
        label: "b",
        source: "b",
        pointers: [{ name: "day", indexSource: "b$i" }],
      },
    ];
    const [p, c] = steps(
      { a: [1, 2], b: [3, 4], a$i: 0, b$i: 0 },
      { a: [1, 2], b: [3, 4], a$i: 1, b$i: 1 },
    );
    expect(noteFor(p, c, v)).toBe("day moves 0 → 1.");
  });
  it("leaves out a pointer move, which the drawing shows, when something else changed", () => {
    expect(note({ height: [1, 8], l: 0, best: 3 }, { height: [1, 8], l: 1, best: 8 })).toBe(
      "best 3 → 8.",
    );
  });
  it("never repeats a structure's contents right after the push that produced them", () => {
    const st = steps({ s: [] }, { s: [2] });
    const sv: ViewSpec[] = [{ kind: "stack", id: "s", label: "s", source: "s" }];
    const text = noteFor(st[0], st[1], sv);
    expect(text).toBe("push 2 onto s.");
    expect(text).not.toContain("[");
  });
  it("falls back, in order, to the reason alone, then the moves, then a plain line", () => {
    const a = { height: [1, 8], l: 0, best: 3 };
    const b = { height: [1, 8], l: 1, best: 3 };
    expect(note(a, b, views, "The shorter wall limits the water.")).toBe(
      "The shorter wall limits the water.",
    );
    expect(note(a, b)).toBe("l moves 0 → 1.");
    expect(note(a, a)).toBe("Nothing drawn changes here.");
    expect(note(a, a, views, "Same.")).toBe("Same.");
  });
  it("describes the first beat as the start", () => {
    const [first] = steps({ height: [1, 8], l: 0, best: 0 });
    expect(noteFor(undefined, first, views)).toBe("Start: best = 0.");
  });
  it("says so when nothing drawn changes", () => {
    expect(note({ height: [1], l: 0, best: 1 }, { height: [1], l: 0, best: 1 })).toBe(
      "Nothing drawn changes here.",
    );
  });
  it("covers cell and swap on an array", () => {
    const a = steps({ height: [1, 2, 3] }, { height: [1, 5, 3] }, { height: [3, 5, 1] });
    const v: ViewSpec[] = [{ kind: "array", id: "height", label: "height", source: "height" }];
    expect(eventsFor(a[0], a[1], v)).toEqual([
      { type: "cell", view: "height", index: 1, from: 2, to: 5 },
    ]);
    expect(noteFor(a[0], a[1], v)).toBe("height[1] = 5.");
    expect(noteFor(a[1], a[2], v)).toBe("swap height[0] and height[2].");
  });
  it("covers push and pop on a stack, enqueue and dequeue on a queue", () => {
    const st = steps({ s: [] }, { s: [2] }, { s: [2, 4] }, { s: [2] });
    const sv: ViewSpec[] = [{ kind: "stack", id: "s", label: "stack", source: "s" }];
    expect(noteFor(st[1], st[2], sv)).toBe("push 4 onto stack.");
    expect(noteFor(st[2], st[3], sv)).toBe("pop 4 off stack.");
    const q = steps({ q: [1, 2] }, { q: [1, 2, 3] }, { q: [2, 3] });
    const qv: ViewSpec[] = [{ kind: "queue", id: "q", label: "window", source: "q" }];
    expect(noteFor(q[0], q[1], qv)).toBe("enqueue 3 onto window.");
    expect(noteFor(q[1], q[2], qv)).toBe("dequeue 1 off window.");
  });
  it("covers put and remove on a map and a set", () => {
    const m = steps({ m: new Map<string, number>() }, { m: new Map([["a", 1]]) }, { m: new Map() });
    const mv: ViewSpec[] = [{ kind: "map", id: "m", label: "seen", source: "m", shape: "map" }];
    expect(noteFor(m[0], m[1], mv)).toBe('seen["a"] = 1.');
    expect(noteFor(m[1], m[2], mv)).toBe('remove "a" from seen.');
    const s = steps({ s: new Set<number>() }, { s: new Set([7]) });
    const sv: ViewSpec[] = [{ kind: "map", id: "s", label: "set", source: "s", shape: "set" }];
    expect(noteFor(s[0], s[1], sv)).toBe("add 7 to set.");
  });
  it("names every change in a long beat, never a count, and names a string with quotes", () => {
    const v: ViewSpec[] = ["a", "b", "c", "d", "e"].map((n) => ({
      kind: "scalar",
      id: n,
      label: n,
      source: n,
    }));
    expect(note({ a: 0, b: 0, c: 0, d: 0, e: 0 }, { a: 1, b: 1, c: 1, d: 1, e: 1 }, v)).toBe(
      "a 0 → 1, b 0 → 1, c 0 → 1, d 0 → 1, e 0 → 1.",
    );
    expect(
      note({ t: "a" }, { t: "ab" }, [{ kind: "scalar", id: "t", label: "text", source: "t" }]),
    ).toBe('text "a" → "ab".');
  });
  it("derives a note for every step with the whys keyed by marker", () => {
    const s = steps({ best: 0 }, { best: 2 });
    const v: ViewSpec[] = [{ kind: "scalar", id: "best", label: "best", source: "best" }];
    expect(derivedNotes(s, v, { m1: { why: "A better area." } })).toEqual([
      "Start: best = 0.",
      "best 0 → 2. A better area.",
    ]);
  });
  it("has a sentence for every event type", () => {
    expect(EVENT_TYPES).toHaveLength(11);
    expect(sentence({ type: "set", view: "x", from: "a", to: "b" }, (v) => v)).toBe('x "a" → "b"');
  });
  it("turns tagged values into plain data without ids", () => {
    const [s] = steps({ a: [1, [2]], n: NaN });
    expect(plain(s.vars.a)).toEqual([1, [2]]);
    expect(plain(s.vars.n)).toBeNaN();
  });
});

describe("titles in a sentence", () => {
  it("lowercases a title so a note does not capitalise mid-sentence", () => {
    expect(inSentence("Best")).toBe("best");
    expect(inSentence("Max Area")).toBe("max area");
    expect(inSentence("index stack")).toBe("index stack");
  });
  it("keeps an acronym", () => {
    expect(inSentence("DP table")).toBe("DP table");
  });
  it("names the view by its title, lowercased, in a note", () => {
    const v: ViewSpec[] = [{ kind: "scalar", id: "maxArea", label: "Max Area", source: "maxArea" }];
    const [p, c] = steps({ maxArea: 3 }, { maxArea: 8 });
    expect(noteFor(p, c, v)).toBe("max area 3 → 8.");
  });
});
