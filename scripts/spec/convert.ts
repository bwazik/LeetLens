/**
 * The converter: a legacy approach into a WalkSpec.
 *
 * The code, label, summary and beat ceiling come from the legacy approach as it
 * is. What a legacy approach never said in one place (which variables are drawn,
 * which overlays, the complexity) is the conversion table, written by hand once
 * per approach and checked by conformance, never guessed. `ids` maps each legacy
 * view id to the id the derived view gets (the variable name), so a legacy view
 * with no honest derived view shows up as a failure, not a rename.
 */
import { initialValues, type ApproachSpec, type DemoSpec } from "../../src/lib/demo";
import { WalkSpecSchema, type Watch, type WalkSpec } from "../../src/lib/spec/schema";

export interface Conversion {
  complexity: { time: string; space: string };
  watch: Watch[];
  ids: Record<string, string>;
}

const pointer = (v: string, label?: string, clamp?: boolean) => ({
  role: "pointer" as const,
  var: v,
  ...(label ? { label } : {}),
  ...(clamp ? { clamp } : {}),
});

export const CONVERSIONS: Record<string, Conversion> = {
  "container-with-most-water-two-pointers-11/two-pointers": {
    complexity: { time: "O(n)", space: "O(1)" },
    watch: [{ name: "height", overlays: [pointer("left"), pointer("right")] }, "maxArea"],
    ids: { heights: "height", maxArea: "maxArea" },
  },
};

CONVERSIONS["sliding-window-maximum-239/deque"] = {
  complexity: { time: "O(n)", space: "O(k)" },
  watch: [
    { name: "nums", overlays: [pointer("i")] },
    { name: "window", as: "queue" },
    {
      name: "best",
      expr: "window.length > 0 ? nums[window[0]] : popped < 0 ? 0 : nums[popped]",
    },
  ],
  ids: { nums: "nums", window: "window", best: "best" },
};

CONVERSIONS["largest-rectangle-in-histogram-84/monotonic-stack"] = {
  complexity: { time: "O(n)", space: "O(n)" },
  watch: [
    { name: "heights", overlays: [pointer("i", "bar"), pointer("top", "popped")] },
    { name: "indexStack", as: "stack" },
    "best",
  ],
  ids: { bars: "heights", pending: "indexStack", best: "best" },
};

CONVERSIONS["daily-temperatures-739/monotonic-stack"] = {
  complexity: { time: "O(n)", space: "O(n)" },
  watch: [
    { name: "answer", tones: "zero-out", overlays: [pointer("i", "day", true)] },
    { name: "temperatures", overlays: [pointer("i", "day", true)] },
    { name: "stack", as: "stack" },
  ],
  ids: { waits: "answer", temps: "temperatures", waiting: "stack" },
};

CONVERSIONS["decode-string-394/stack"] = {
  complexity: { time: "O(n)", space: "O(n)" },
  watch: [
    { name: "chars", expr: "s.split('')", tones: "char-class", overlays: [pointer("i")] },
    "number",
    "text",
    { name: "counts", as: "stack" },
    { name: "pieces", as: "stack" },
  ],
  ids: { input: "chars", number: "number", text: "text", counts: "counts", pieces: "pieces" },
};

/**
 * Approaches that do not convert, and why. Each reason is a view the spec
 * vocabulary cannot say honestly, so it is reported, not worked around.
 */
export const NOT_CONVERTED: Record<string, string> = {
  "decode-string-394/count-build":
    "its copy loop changes `buffer` between beats with no `// @step` marker; the strict check that catches a state change with no beat is kept, so the approach does not convert",
  "daily-temperatures-739/brute-force-scan":
    "its `look` and `no warmer` pointers are the expressions i + d and `beat === 'none' ? i : -1`, not variables; an overlay names a variable, and a marker name is not visible to a spec",
  "largest-rectangle-in-histogram-84/expand-around-each-bar":
    "its `area` scalar is blank except at the `bar` beat (`beat === 'bar' ? ... : ''`); a spec expression may read only declared names, and showing the area at every beat would draw a different picture",
};

export function convertApproach(demo: DemoSpec, approach: ApproachSpec): WalkSpec {
  const key = demo.id + "/" + approach.id;
  const conversion = CONVERSIONS[key];
  if (!conversion) throw new Error("no conversion written for " + key);
  // Titles come from what the legacy view said, so the converted picture reads the same.
  const legacy = approach.build(initialValues(demo));
  const titled = conversion.watch.map((w): Watch => {
    const name = typeof w === "string" ? w : w.name;
    const legacyId = Object.keys(conversion.ids).find((k) => conversion.ids[k] === name);
    const label = legacy.views.find((v) => v.id === legacyId)?.label;
    if (!label) return w;
    return typeof w === "string" ? { name: w, label } : { ...w, label };
  });
  return WalkSpecSchema.parse({
    schema: 1,
    id: approach.id,
    label: approach.label,
    summary: approach.summary,
    complexity: conversion.complexity,
    ...(approach.beats ? { beats: approach.beats } : {}),
    code: approach.run.source.split("\n"),
    watch: titled,
  });
}
