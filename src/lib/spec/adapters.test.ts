import { describe, expect, it } from "vitest";
import { adapt } from "./adapters";
import type { ResolvedVar } from "./kinds";

const rv = (
  p: Partial<ResolvedVar> & Pick<ResolvedVar, "name" | "kind" | "view">,
): ResolvedVar => ({
  label: p.name,
  overlays: [],
  ...p,
});
const pointer = (v: string, label?: string) => ({
  role: "pointer" as const,
  var: v,
  label,
  vars: [v],
});

describe("adapters", () => {
  it("draws an array with its pointer overlays and a scalar, in watch order", () => {
    const r = adapt([
      rv({
        name: "height",
        kind: "array",
        view: "array",
        overlays: [pointer("l"), pointer("r", "right")],
      }),
      rv({ name: "best", kind: "scalar", view: "scalar" }),
    ]);
    expect(r).toEqual({
      ok: true,
      value: {
        context: [],
        watch: ["height", "l", "r", "best"],
        views: [
          {
            kind: "array",
            id: "height",
            label: "height",
            source: "height",
            pointers: [
              { name: "l", indexSource: "l" },
              { name: "right", indexSource: "r" },
            ],
          },
          { kind: "scalar", id: "best", label: "best", source: "best" },
        ],
      },
    });
  });
  it("draws a range as two pointers", () => {
    const r = adapt([
      rv({
        name: "a",
        kind: "array",
        view: "array",
        overlays: [{ role: "range", var: "lo,hi", vars: ["lo", "hi"] }],
      }),
    ]);
    expect(r.ok && r.value.views[0]).toMatchObject({
      pointers: [
        { name: "lo", indexSource: "lo" },
        { name: "hi", indexSource: "hi" },
      ],
    });
  });
  it("keeps a computed value as an expression entry named for the view", () => {
    const r = adapt([rv({ name: "chars", kind: "array", view: "array", expr: "s.split('')" })]);
    expect(r.ok && r.value.watch).toEqual([{ name: "chars", expr: "s.split('')" }]);
  });
  it("adapts stack, queue, map and set", () => {
    const r = adapt([
      rv({ name: "st", kind: "stack", view: "stack" }),
      rv({ name: "q", kind: "queue", view: "queue" }),
      rv({ name: "m", kind: "map", view: "map" }),
      rv({ name: "s", kind: "set", view: "map" }),
    ]);
    expect(r.ok && r.value.views.map((v) => v.kind)).toEqual(["stack", "queue", "map", "map"]);
    expect(r.ok && r.value.views.map((v) => ("shape" in v ? v.shape : null))).toEqual([
      null,
      null,
      "map",
      "set",
    ]);
  });
  it("shares a pointer entry between two views and rejects a name recorded two ways", () => {
    const shared = adapt([
      rv({ name: "a", kind: "array", view: "array", overlays: [pointer("i")] }),
      rv({ name: "b", kind: "array", view: "array", overlays: [pointer("i")] }),
      rv({ name: "i", kind: "scalar", view: "scalar" }),
    ]);
    expect(shared.ok && shared.value.watch).toEqual(["a", "i", "b"]);
    const clash = adapt([
      rv({ name: "i", kind: "scalar", view: "scalar", expr: "i + 1" }),
      rv({ name: "a", kind: "array", view: "array", overlays: [pointer("i")] }),
    ]);
    expect(clash.ok).toBe(false);
  });
  it("writes a tone entry that calls the compiler-owned rule", () => {
    const r = adapt([rv({ name: "waits", kind: "array", view: "array", tones: "zero-out" })]);
    expect(r).toMatchObject({
      ok: true,
      value: {
        watch: ["waits", { name: "waits$tones", expr: "__toneZeroOut(waits)" }],
        views: [{ kind: "array", tonesSource: "waits$tones" }],
        context: ["__toneZeroOut"],
      },
    });
  });
  it("applies a tone rule to the computed value when the watch has an expr", () => {
    const r = adapt([
      rv({ name: "chars", kind: "array", view: "array", expr: "s.split('')", tones: "char-class" }),
    ]);
    expect(r.ok && r.value.watch).toEqual([
      { name: "chars", expr: "s.split('')" },
      { name: "chars$tones", expr: "__toneCharClass(s.split(''))" },
    ]);
  });
  it("clamps a pointer only when asked, onto the host's length", () => {
    const plainPtr = adapt([
      rv({ name: "temps", kind: "array", view: "array", overlays: [pointer("i")] }),
    ]);
    expect(plainPtr.ok && plainPtr.value.context).toEqual([]);
    const clamped = adapt([
      rv({
        name: "temps",
        kind: "array",
        view: "array",
        overlays: [{ role: "pointer", var: "i", label: "day", clamp: true, vars: ["i"] }],
      }),
    ]);
    expect(clamped).toMatchObject({
      ok: true,
      value: {
        watch: ["temps", { name: "temps$i$clamp", expr: "__clamp(i, (temps).length)" }],
        views: [{ pointers: [{ name: "day", indexSource: "temps$i$clamp" }] }],
        context: ["__clamp"],
      },
    });
  });
  it("reports overlays that have no slot yet", () => {
    const r = adapt([
      rv({
        name: "a",
        kind: "array",
        view: "array",
        overlays: [{ role: "visited", var: "seen", vars: ["seen"] }],
        tones: "zero-out",
      }),
      rv({
        name: "m",
        kind: "map",
        view: "map",
        overlays: [{ role: "current", var: "k", vars: ["k"] }],
      }),
    ]);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.errors.length).toBe(2);
  });
});
