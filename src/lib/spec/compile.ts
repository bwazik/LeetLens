/**
 * compile.ts - a WalkSpec in, a Plan out, through the runtime that already exists.
 *
 * Two runs. The first records every name the spec mentions, raw, so a kind can be
 * resolved from what was actually recorded. The second runs the adapters' watch
 * entries with the compiler-owned context and turns the steps into a plan whose
 * notes are derived (what changed, then the model's reason). Both use
 * `runProgram` unchanged: the text that runs is the text on screen.
 */
import { toPlan, type Plan, type ViewSpec } from "../plan";
import { runProgram, type WatchEntry } from "../trace";
import type { Step, TaggedValue } from "../trace/values";
import { adapt } from "./adapters";
import { analyzeWalk, type Analysis } from "./analyze";
import { resolveWatch, type Observed, type ResolvedVar } from "./kinds";
import { layout as layoutOf } from "./layout";
import { plain } from "./events";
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
  | { ok: true; plan: Plan; resolved: ResolvedVar[]; analysis: Analysis }
  | {
      ok: false;
      stage: "analyze" | "resolve" | "adapt" | "layout" | "run";
      errors: string[];
      analysis?: Analysis;
    };

/**
 * A scalar the run changes is the thing the walk is working out, so it is drawn
 * large. Emphasis is a property of the view, not of one beat: the card is large
 * for the whole walk and its value pulses in the beats where it changes.
 */
export function emphasizeChanging(views: ViewSpec[], steps: Step[]): ViewSpec[] {
  return views.map((view) => {
    if (view.kind !== "scalar") return view;
    const changes = steps.some(
      (step, i) =>
        i > 0 &&
        JSON.stringify(plain(step.vars[view.source])) !==
          JSON.stringify(plain(steps[i - 1].vars[view.source])),
    );
    return changes ? { ...view, emphasis: true } : view;
  });
}

const nameOf = (w: WalkSpec["watch"][number]) => (typeof w === "string" ? w : w.name);

/** Every name the first run must record: each watch name (or its expr) and each overlay variable. */
function probeEntries(spec: WalkSpec): WatchEntry[] {
  const out = new Map<string, WatchEntry>();
  for (const w of spec.watch) {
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

export function compileWalk(spec: WalkSpec, input: CompileInput): Compiled {
  const analysis = analyzeWalk(spec, input.entry);
  if (analysis.errors.length > 0)
    return { ok: false, stage: "analyze", errors: analysis.errors, analysis };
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
    return { ok: false, stage: "run", errors: [String((error as Error).message)], analysis };
  }

  const resolved: ResolvedVar[] = [];
  const errors: string[] = [];
  for (const w of spec.watch) {
    const r = resolveWatch(w, observed);
    if (r.ok) resolved.push(r.value);
    else errors.push(...r.errors);
  }
  if (errors.length > 0) return { ok: false, stage: "resolve", errors, analysis };
  observed = {};

  const adapted = adapt(resolved);
  if (!adapted.ok) return { ok: false, stage: "adapt", errors: adapted.errors, analysis };
  const placed = layoutOf(adapted.value.views);
  if (!placed.ok) return { ok: false, stage: "layout", errors: placed.errors, analysis };

  let returned: unknown;
  try {
    const { trace } = runProgram({
      ...base,
      args: structuredClone(input.args),
      watch: adapted.value.watch,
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
    const plan = toPlan(trace, {
      id: spec.id,
      views: emphasizeChanging(adapted.value.views, trace.steps),
      layout: placed.layout,
      quote: input.quote ?? (typeof input.args[0] === "string" && typeof returned === "string"),
      ...(legend.length ? { legend } : {}),
    });
    return { ok: true, plan, resolved, analysis };
  } catch (error) {
    return { ok: false, stage: "run", errors: [String((error as Error).message)], analysis };
  }
}
