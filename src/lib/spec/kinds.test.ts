import { describe, expect, it } from "vitest";
import type { TaggedValue } from "../trace/values";
import { humanize, inferKind, KINDS, resolveWatch, type Observed } from "./kinds";

const num = (v: number): TaggedValue => ({ t: "num", v });
const str = (v: string): TaggedValue => ({ t: "str", v });
const arr = (...items: TaggedValue[]): TaggedValue => ({ t: "arr", id: "a", items });

const fail = (r: ReturnType<typeof resolveWatch>) => (r.ok ? [] : r.errors).join(" | ");

describe("inference from recorded shapes", () => {
  it("maps each shape to its kind", () => {
    expect(inferKind(num(1))).toBe("scalar");
    expect(inferKind(str("a"))).toBe("scalar");
    expect(inferKind({ t: "bool", v: true })).toBe("scalar");
    expect(inferKind(arr(num(1), num(2)))).toBe("array");
    expect(inferKind(arr())).toBe("array");
    expect(inferKind({ t: "map", id: "m", entries: [] })).toBe("map");
    expect(inferKind({ t: "obj", id: "o", entries: [] })).toBe("map");
    expect(inferKind({ t: "set", id: "s", items: [num(1)] })).toBe("set");
  });
  it("has no v1 kind for nested arrays, null or undefined", () => {
    expect(inferKind(arr(arr(num(1))))).toBeNull();
    expect(inferKind({ t: "null" })).toBeNull();
    expect(inferKind(undefined)).toBeNull();
  });
  it("draws a set through the map view and a stack or queue through their own", () => {
    expect(KINDS.set.view).toBe("map");
    expect(KINDS.stack.view).toBe("stack");
    expect(KINDS.queue.view).toBe("queue");
    expect(KINDS.stack.needsAs && KINDS.queue.needsAs).toBe(true);
  });
});

describe("resolveWatch", () => {
  const obs: Observed = {
    height: [arr(num(1), num(8)), arr(num(1), num(8))],
    l: [num(0), num(1)],
    r: [num(1), num(1)],
    best: [num(0), num(8)],
    stack: [arr(), arr(num(0))],
    grid: [arr(arr(num(1)))],
    seen: [{ t: "set", id: "s", items: [] }],
    flags: [arr({ t: "bool", v: false })],
    late: [{ t: "undef" }, num(3)],
    word: [str("ab")],
  };

  it("infers a scalar and an array with pointer overlays", () => {
    expect(resolveWatch("best", obs)).toMatchObject({
      ok: true,
      value: { kind: "scalar", view: "scalar" },
    });
    const r = resolveWatch(
      {
        name: "height",
        overlays: [
          { role: "pointer", var: "l" },
          { role: "pointer", var: "r", clamp: true },
        ],
      },
      obs,
    );
    expect(r).toMatchObject({ ok: true, value: { kind: "array", view: "array" } });
    expect(r.ok && r.value.overlays.map((o) => o.vars)).toEqual([["l"], ["r"]]);
  });
  it("skips a leading undefined when it decides the kind", () => {
    expect(resolveWatch("late", obs)).toMatchObject({ ok: true, value: { kind: "scalar" } });
  });
  it("turns an array into a stack or queue only through as", () => {
    expect(resolveWatch("stack", obs)).toMatchObject({ ok: true, value: { kind: "array" } });
    expect(resolveWatch({ name: "stack", as: "stack" }, obs)).toMatchObject({
      ok: true,
      value: { kind: "stack", view: "stack" },
    });
    expect(resolveWatch({ name: "stack", as: "queue" }, obs)).toMatchObject({
      ok: true,
      value: { view: "queue" },
    });
  });
  it("checks as against the recorded shape", () => {
    const r = resolveWatch({ name: "best", as: "stack" }, obs);
    expect(r.ok).toBe(false);
    expect(fail(r)).toContain("array, stack, queue, map, set");
    expect(resolveWatch({ name: "height", as: "map" }, obs).ok).toBe(false);
    expect(fail(resolveWatch({ name: "grid", as: "array" }, obs))).toContain("nested");
  });
  it("reports a nested array and a name that was never recorded", () => {
    expect(fail(resolveWatch("grid", obs))).toContain("needs-view");
    expect(fail(resolveWatch("nope", obs))).toContain("never recorded");
  });
  it("lets a set or object be a map-view kind", () => {
    expect(resolveWatch("seen", obs)).toMatchObject({
      ok: true,
      value: { kind: "set", view: "map" },
    });
  });
  it("accepts a range of two variables and a visited bool array", () => {
    const r = resolveWatch(
      {
        name: "height",
        overlays: [
          { role: "range", var: "l, r" },
          { role: "visited", var: "flags" },
        ],
      },
      obs,
    );
    expect(r.ok && r.value.overlays[0].vars).toEqual(["l", "r"]);
  });
  it("names what a kind takes when an overlay does not fit", () => {
    expect(
      fail(resolveWatch({ name: "best", overlays: [{ role: "pointer", var: "l" }] }, obs)),
    ).toContain("no overlays");
    expect(
      fail(resolveWatch({ name: "height", overlays: [{ role: "current", var: "l" }] }, obs)),
    ).toContain("pointer, range, visited");
    expect(
      fail(resolveWatch({ name: "height", overlays: [{ role: "frontier", var: "l" }] }, obs)),
    ).toContain("needs-view");
    expect(
      fail(resolveWatch({ name: "height", overlays: [{ role: "range", var: "l" }] }, obs)),
    ).toContain("two variables");
    expect(
      fail(resolveWatch({ name: "height", overlays: [{ role: "pointer", var: "word" }] }, obs)),
    ).toContain("index must be a number");
    expect(
      fail(resolveWatch({ name: "height", overlays: [{ role: "visited", var: "l" }] }, obs)),
    ).toContain("bool array or a set");
    expect(
      fail(
        resolveWatch(
          { name: "height", overlays: [{ role: "range", var: "l,r", clamp: true }] },
          obs,
        ),
      ),
    ).toContain("clamp belongs to a pointer");
  });
  it("allows tones only on an array", () => {
    expect(resolveWatch({ name: "height", tones: "zero-out" }, obs)).toMatchObject({
      ok: true,
      value: { tones: "zero-out" },
    });
    expect(fail(resolveWatch({ name: "best", tones: "zero-out" }, obs))).toContain(
      "tones belong to an array",
    );
  });
  it("keeps an expr on the resolved variable", () => {
    expect(resolveWatch({ name: "best", expr: "best * 2" }, obs)).toMatchObject({
      ok: true,
      value: { expr: "best * 2" },
    });
  });
});

describe("view titles", () => {
  it("splits a variable name into words when the spec gives no label", () => {
    expect(humanize("maxArea")).toBe("Max area");
    expect(humanize("indexStack")).toBe("Index stack");
    expect(humanize("best")).toBe("Best");
    expect(humanize("out_of_order")).toBe("Out of order");
  });
  it("uses the spec's label when there is one", () => {
    const observed: Observed = { best: [num(1)] };
    const plain = resolveWatch("best", observed);
    const named = resolveWatch({ name: "best", label: "Best so far" }, observed);
    expect(plain.ok && plain.value.label).toBe("Best");
    expect(named.ok && named.value.label).toBe("Best so far");
  });
});
