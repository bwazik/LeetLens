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
  /** One sentence of meaning per beat marker, written once per approach. No digits: the numbers come from the run. */
  whys: Record<string, string>;
  /** Optional sentence per marker over tracked values: `{name}` placeholders, no typed digits. */
  details?: Record<string, string>;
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
    watch: [
      { name: "height", overlays: [pointer("left"), pointer("right")] },
      "maxArea",
      // Tracked, not drawn: legacy draws no card for the area just measured either.
      { name: "area", expr: "area", draw: false },
    ],
    details: { "move-left": "area was {area}", "move-right": "area was {area}" },
    whys: {
      init: "Start with the widest container, since the width can only shrink from here.",
      "move-left":
        "The left wall is the shorter one, so moving it is the only way to raise the water level.",
      "move-right":
        "The right wall is no taller, so moving it inward is the only way to find a higher level.",
      done: "The pointers met, so every container worth checking has been seen.",
    },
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
  whys: {
    open: "The window keeps indexes whose values fall from front to back, so the front is always the largest.",
    add: "Every new position joins the back of the window.",
    drop: "A smaller value at the back can never be the maximum again, so it leaves.",
    emit: "The front holds the largest value in the window, so it is the answer for this position.",
  },
  ids: { nums: "nums", window: "window", best: "best" },
};

CONVERSIONS["largest-rectangle-in-histogram-84/monotonic-stack"] = {
  complexity: { time: "O(n)", space: "O(n)" },
  watch: [
    { name: "heights", overlays: [pointer("i", "bar"), pointer("top", "popped")] },
    { name: "indexStack", as: "stack" },
    "best",
    // Tracked, not drawn: legacy draws no height, width or area card either.
    { name: "height", expr: "typeof top === 'undefined' ? 0 : heights[top]", draw: false },
    { name: "width", expr: "typeof top === 'undefined' ? 0 : i - left", draw: false },
    {
      name: "area",
      expr: "typeof top === 'undefined' ? 0 : heights[top] * (i - left)",
      draw: false,
    },
  ],
  details: {
    "pop-area": "{height} tall and {width} wide: {height} × {width} = {area}",
    flush: "{height} tall and {width} wide: {height} × {width} = {area}",
  },
  whys: {
    push: "A bar waits on the stack while bars to its right may still reach back to it.",
    "pop-area": "A lower bar ends the one on top, so its widest rectangle can be measured now.",
    flush: "Bars still waiting never met a lower bar, so each one reaches to the end of the row.",
    done: "Every bar has been pushed and popped, so the best rectangle seen is the largest.",
  },
  ids: { bars: "heights", pending: "indexStack", best: "best" },
};

CONVERSIONS["daily-temperatures-739/monotonic-stack"] = {
  complexity: { time: "O(n)", space: "O(n)" },
  watch: [
    { name: "answer", tones: "zero-out", overlays: [pointer("i", "day", true)] },
    { name: "temperatures", overlays: [pointer("i", "day", true)] },
    { name: "stack", as: "stack" },
  ],
  whys: {
    push: "Nothing colder waits on top, so this day goes on and waits for a warmer one.",
    pop: "A warmer day answers every colder day waiting on top of the stack.",
    done: "Days still waiting never met a warmer day, so their answers stay at zero.",
  },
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
  whys: {
    init: "Start with empty stacks and read the string from left to right.",
    digit: "Digits build up the repeat count one place at a time.",
    open: "An open bracket saves the count and the text so far, then starts fresh inside.",
    letters: "Letters inside a bracket pile up as the text to repeat.",
    close: "A close bracket repeats the text by the saved count and joins it to what came before.",
    done: "The whole string has been read, so the text is the decoded answer.",
  },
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
    const view = legacy.views.find((v) => v.id === legacyId);
    if (!view) return w;
    const extra = {
      label: view.label,
      ...("hint" in view && view.hint ? { hint: view.hint } : {}),
      ...(view.kind === "scalar" && view.emphasis ? { emphasis: true } : {}),
    };
    return typeof w === "string" ? { name: w, ...extra } : { ...w, ...extra };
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
    notes: Object.fromEntries(
      Object.entries(conversion.whys).map(([marker, why]) => [
        marker,
        { why, ...(conversion.details?.[marker] ? { detail: conversion.details[marker] } : {}) },
      ]),
    ),
  });
}
