/**
 * build.ts - a WalkSpec in, a Plan out (analysis already passed), through the runtime that already exists.
 *
 * Two runs. The first records every name the spec mentions, raw, so a kind can be
 * resolved from what was actually recorded. The second runs the adapters' watch
 * entries with the compiler-owned context and turns the steps into a plan whose
 * notes are derived (what changed, then the model's reason). Both use
 * `runProgram` unchanged: the text that runs is the text on screen.
 */
import { toPlan, type Plan } from "../plan";
import { runProgram, type WatchEntry } from "../trace";
import type { TaggedValue } from "../trace/values";
import { adapt } from "./adapters";
import type { Analysis } from "./analyze";
import { resolveWatch, type Observed, type ResolvedVar } from "./kinds";
import { layout as layoutOf } from "./layout";
import { derivedNotes } from "./notes";
import type { WalkSpec } from "./schema";
import { contextFor, legendFor } from "./tones";

export interface CompileInput {
  /** Function name in `code`. */
  entry: string;
  args: unknown[];
  title: string;
  /** The input as the header shows it. */
  input: string;
  format?: (value: unknown) => string;
  /** Whether the header wraps input and result in quotes. Default: when the first argument and the result are both strings. */
  quote?: boolean;
  maxSteps?: number;
}

export type Compiled =
  | {
      ok: true;
      plan: Plan;
      resolved: ResolvedVar[];
      analysis: Analysis;
      /** What the second run recorded and the compiler-owned context keys it called: enough to run the same walk elsewhere (the gates). */
      run: { watch: WatchEntry[]; context: string[] };
    }
  | {
      ok: false;
      stage: "analyze" | "resolve" | "adapt" | "layout" | "run";
      errors: string[];
      analysis?: Analysis;
      /** The error a run threw, kept so a caller can read its stack (which guard threw). */
      cause?: unknown;
    };

const nameOf = (w: WalkSpec["watch"][number]) => (typeof w === "string" ? w : w.name);
const isHidden = (w: WalkSpec["watch"][number]) => typeof w !== "string" && w.draw === false;

/** Every name the first run must record: each watch name (or its expr) and each overlay variable. */
function probeEntries(spec: WalkSpec): WatchEntry[] {
  const out = new Map<string, WatchEntry>();
  for (const w of spec.watch) {
    if (isHidden(w)) continue;
    const name = nameOf(w);
    if (typeof w === "string") out.set(name, name);
    else {
      out.set(name, w.expr ? { name, expr: w.expr } : name);
      for (const o of w.overlays ?? [])
        for (const v of o.role === "range" ? o.var.split(",").map((x) => x.trim()) : [o.var])
          if (!out.has(v)) out.set(v, v);
    }
  }
  return [...out.values()];
}

export function buildWalk(
  spec: WalkSpec,
  input: CompileInput,
  analysis: Analysis = {
    markers: [],
    keys: [],
    declared: [],
    unwatched: [],
    errors: [],
    issues: [],
  },
): Compiled {
  const source = spec.code.join("\n");
  const base = {
    title: input.title,
    input: input.input,
    source,
    entry: input.entry,
    args: structuredClone(input.args),
    notes: {},
    format: input.format,
    maxSteps: input.maxSteps,
  };

  let observed: Observed = {};
  try {
    const probe = runProgram({ ...base, watch: probeEntries(spec) });
    for (const step of probe.trace.steps)
      for (const [name, value] of Object.entries(step.vars))
        (observed[name] ??= []).push(value as TaggedValue);
  } catch (error) {
    return {
      ok: false,
      stage: "run",
      errors: [String((error as Error).message)],
      analysis,
      cause: error,
    };
  }

  const resolved: ResolvedVar[] = [];
  const errors: string[] = [];
  for (const w of spec.watch) {
    if (isHidden(w)) continue;
    const r = resolveWatch(w, observed);
    if (r.ok) resolved.push(r.value);
    else errors.push(...r.errors);
  }
  if (errors.length > 0) return { ok: false, stage: "resolve", errors, analysis };
  observed = {};

  const adapted = adapt(resolved);
  if (!adapted.ok) return { ok: false, stage: "adapt", errors: adapted.errors, analysis };
  // Tracked-only values: recorded each beat, drawn nowhere.
  const hidden: WatchEntry[] = [];
  for (const w of spec.watch) {
    if (!isHidden(w) || typeof w === "string") continue;
    if (adapted.value.watch.some((e) => (typeof e === "string" ? e : e.name) === w.name))
      return {
        ok: false,
        stage: "adapt",
        errors: [w.name + ": the name is already recorded for a drawn view"],
        analysis,
      };
    hidden.push({ name: w.name, expr: w.expr ?? w.name });
  }
  const placed = layoutOf(adapted.value.views);
  if (!placed.ok) return { ok: false, stage: "layout", errors: placed.errors, analysis };

  let returned: unknown;
  try {
    const { trace } = runProgram({
      ...base,
      args: structuredClone(input.args),
      watch: [...adapted.value.watch, ...hidden],
      context: contextFor(adapted.value.context),
      format: (value) => {
        returned = value;
        return input.format ? input.format(value) : String(value);
      },
    });
    const legend = legendFor(resolved.map((r) => r.tones));
    const notes = derivedNotes(trace.steps, adapted.value.views, spec.notes);
    trace.steps.forEach((step, i) => {
      step.note = notes[i] ?? step.note;
    });
    // A pointer whose index was never recorded would reach the plan as a missing value,
    // and a missing index reads as 0: the arrow lands on the first cell and claims the
    // run was there. -1 is the hidden position the renderer already knows.
    const hiddenPointers: string[] = [];
    for (const view of adapted.value.views) {
      for (const pointer of "pointers" in view ? (view.pointers ?? []) : []) {
        let seen = false;
        for (const step of trace.steps) {
          const index = step.vars[pointer.indexSource];
          if (index === undefined || index.t === "undef")
            step.vars[pointer.indexSource] = { t: "num", v: -1 };
          else seen = true;
        }
        if (!seen && !hiddenPointers.includes(pointer.indexSource))
          hiddenPointers.push(pointer.indexSource);
      }
    }
    const plan = toPlan(trace, {
      id: spec.id,
      views: adapted.value.views,
      layout: placed.layout,
      quote: input.quote ?? (typeof input.args[0] === "string" && typeof returned === "string"),
      ...(legend.length ? { legend } : {}),
    });
    // A pointer no beat ever defines is not a pointer that has not been set yet: it is
    // one that never will be, so the plan says so for the reach gate to name.
    if (hiddenPointers.length > 0) plan.hiddenPointers = hiddenPointers;
    return {
      ok: true,
      plan,
      resolved,
      analysis,
      run: { watch: [...adapted.value.watch, ...hidden], context: adapted.value.context },
    };
  } catch (error) {
    return {
      ok: false,
      stage: "run",
      errors: [String((error as Error).message)],
      analysis,
      cause: error,
    };
  }
}
