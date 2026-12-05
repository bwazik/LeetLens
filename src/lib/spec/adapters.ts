/**
 * adapters.ts - one adapter per kind: a resolved variable in, the watch entries
 * that record it and the ViewSpec that draws it out.
 *
 * ViewSpec sources are flat names in a step's `vars`, so an adapter works in
 * the same text-substitution mechanism run.ts already has: it adds a watch entry
 * whose expression reads the function's own names. For the flat kinds the
 * expression is the name itself (or the model's `expr`); the grid adapter that
 * writes `dp.flat()` is M7. A pointer is its own entry, shared by every view
 * that names the same variable.
 */
import type { ViewSpec } from "../plan";
import type { WatchEntry } from "../trace";
import type { ResolvedOverlay, ResolvedVar } from "./kinds";
import { CLAMP_KEY, TONE_KEYS } from "./tones";

export interface Adapted {
  watch: WatchEntry[];
  views: ViewSpec[];
  /** Compiler-owned context keys the watch entries call (see tones.ts). */
  context: string[];
}

export type Adaptation = { ok: true; value: Adapted } | { ok: false; errors: string[] };

type Pointers = Array<{ name: string; indexSource: string }>;

const entryName = (e: WatchEntry) => (typeof e === "string" ? e : e.name);
const entryExpr = (e: WatchEntry) => (typeof e === "string" ? e : e.expr);

/** The view's value source and the entry that records it. */
function valueEntry(v: ResolvedVar): WatchEntry {
  return v.expr ? { name: v.name, expr: v.expr } : v.name;
}

function pointersOf(
  overlays: ResolvedOverlay[],
  errors: string[],
  host: ResolvedVar,
  context: Set<string>,
): { pointers: Pointers; entries: WatchEntry[] } {
  const pointers: Pointers = [];
  const entries: WatchEntry[] = [];
  const hostExpr = host.expr ?? host.name;
  for (const o of overlays) {
    if (o.role === "pointer") {
      const variable = o.vars[0] ?? o.var;
      const label = o.label ?? variable;
      if (o.clamp) {
        // Opt-in: an out-of-range index is drawn on the nearest cell.
        const name = host.name + "$" + variable + "$clamp";
        context.add(CLAMP_KEY);
        entries.push({ name, expr: CLAMP_KEY + "(" + variable + ", (" + hostExpr + ").length)" });
        pointers.push({ name: label, indexSource: name });
      } else {
        entries.push(variable);
        pointers.push({ name: label, indexSource: variable });
      }
    } else if (o.role === "range") {
      // The array view has no range slot, so the two ends draw as two pointers.
      for (const end of o.vars) {
        pointers.push({ name: end, indexSource: end });
        entries.push(end);
      }
    } else {
      errors.push(
        host.name + ": the " + o.role + " overlay has no slot in the flat views yet (needs-view)",
      );
    }
  }
  return { pointers, entries };
}

/** Adapts one resolved variable. Errors name the variable and what is missing. */
export function adaptOne(v: ResolvedVar): Adaptation {
  const errors: string[] = [];
  const watch: WatchEntry[] = [valueEntry(v)];
  const views: ViewSpec[] = [];
  const context = new Set<string>();
  const base = { id: v.name, label: v.label, source: v.name };
  const hint = v.hint ? { hint: v.hint } : {};
  switch (v.kind) {
    case "scalar":
      views.push({ kind: "scalar", ...base, ...hint, ...(v.emphasis ? { emphasis: true } : {}) });
      break;
    case "array": {
      const { pointers, entries } = pointersOf(v.overlays, errors, v, context);
      watch.push(...entries);
      let tonesSource: string | undefined;
      if (v.tones) {
        // The rule is a compiler-owned function; the model never writes a tone.
        tonesSource = v.name + "$tones";
        context.add(TONE_KEYS[v.tones]);
        watch.push({
          name: tonesSource,
          expr: TONE_KEYS[v.tones] + "(" + (v.expr ?? v.name) + ")",
        });
      }
      views.push({
        kind: "array",
        ...base,
        ...(pointers.length ? { pointers } : {}),
        ...(tonesSource ? { tonesSource } : {}),
      });
      break;
    }
    case "stack":
      views.push({ kind: "stack", ...base, ...hint });
      break;
    case "queue":
      views.push({ kind: "queue", ...base, ...hint });
      break;
    case "map":
    case "set":
      for (const o of v.overlays)
        errors.push(
          v.name + ": the " + o.role + " overlay on a " + v.kind + " has no slot yet (needs-view)",
        );
      views.push({ kind: "map", ...base, ...hint, shape: v.kind === "set" ? "set" : "map" });
      break;
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { watch, views, context: [...context] } };
}

/** Adapts every variable in watch order. One entry per name; two entries that disagree on an expression are an error. */
export function adapt(vars: ResolvedVar[]): Adaptation {
  const errors: string[] = [];
  const watch: WatchEntry[] = [];
  const views: ViewSpec[] = [];
  const context = new Set<string>();
  const seen = new Map<string, string>();
  for (const v of vars) {
    const one = adaptOne(v);
    if (!one.ok) {
      errors.push(...one.errors);
      continue;
    }
    for (const entry of one.value.watch) {
      const name = entryName(entry);
      const expr = entryExpr(entry);
      const before = seen.get(name);
      if (before === undefined) {
        seen.set(name, expr);
        watch.push(entry);
      } else if (before !== expr) {
        errors.push(
          v.name + ": the name " + name + " is recorded two ways (" + before + " and " + expr + ")",
        );
      }
    }
    if (views.some((w) => w.id === v.name)) errors.push("two watch entries are named " + v.name);
    views.push(...one.value.views);
    for (const key of one.value.context) context.add(key);
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { watch, views, context: [...context] } };
}
