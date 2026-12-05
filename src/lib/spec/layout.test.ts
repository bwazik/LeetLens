import { describe, expect, it } from "vitest";
import type { ViewSpec } from "../plan";
import { layout, LIMITS, pickCanvas } from "./layout";

const arr = (id: string): ViewSpec => ({ kind: "array", id, label: id, source: id });
const scalar = (id: string): ViewSpec => ({ kind: "scalar", id, label: id, source: id });
const stack = (id: string): ViewSpec => ({ kind: "stack", id, label: id, source: id });
const queue = (id: string): ViewSpec => ({ kind: "queue", id, label: id, source: id });

describe("layout", () => {
  it("puts the array on the canvas and the scalars in one panel", () => {
    expect(layout([arr("height"), scalar("area"), scalar("best")])).toEqual({
      ok: true,
      layout: { canvas: "height", panels: [{ id: "panel-1", views: ["area", "best"] }] },
    });
  });
  it("prefers an array over a stack or queue, and breaks ties by watch order", () => {
    expect(pickCanvas([stack("s"), queue("q"), arr("b"), arr("a")])?.id).toBe("b");
    expect(pickCanvas([queue("q"), stack("s")])?.id).toBe("q");
  });
  it("gives each other structure its own panel while they fit", () => {
    const r = layout([arr("waits"), arr("temps"), stack("waiting")]);
    expect(r.ok && r.layout.panels?.map((p) => p.views)).toEqual([["temps"], ["waiting"]]);
  });
  it("merges structures into one panel when the panels would pass the limit", () => {
    const r = layout([
      arr("input"),
      stack("counts"),
      stack("pieces"),
      scalar("number"),
      scalar("text"),
    ]);
    expect(r).toMatchObject({
      ok: true,
      layout: {
        canvas: "input",
        panels: [{ views: ["counts", "pieces"] }, { views: ["number", "text"] }],
      },
    });
  });
  it("drops the lowest priority views past the limit and names them", () => {
    const r = layout([arr("a"), stack("s1"), stack("s2"), stack("s3"), stack("s4"), scalar("x")]);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.dropped).toEqual(["s4"]);
    expect(!r.ok && r.errors[0]).toContain("too-many-views: s4");
  });
  it("draws scalars alone with the first as the canvas, and an empty list as nothing", () => {
    expect(layout([scalar("a"), scalar("b")])).toMatchObject({
      ok: true,
      layout: { canvas: "a", panels: [{ views: ["b"] }] },
    });
    expect(layout([])).toEqual({ ok: true, layout: { canvas: "" } });
  });
  it("uses the gates' limit of two panels", () => {
    expect(LIMITS.panels).toBe(2);
  });
});

describe("one structure with its scalars", () => {
  it("shares a panel, so the structure does not sit in a half-empty column", () => {
    expect(layout([arr("nums"), queue("window"), scalar("best")])).toEqual({
      ok: true,
      layout: { canvas: "nums", panels: [{ id: "panel-1", views: ["window", "best"] }] },
    });
  });
  it("keeps two structures apart, each in its own panel", () => {
    expect(layout([arr("a"), arr("b"), stack("s")])).toEqual({
      ok: true,
      layout: {
        canvas: "a",
        panels: [
          { id: "panel-1", views: ["b"] },
          { id: "panel-2", views: ["s"] },
        ],
      },
    });
  });
});
