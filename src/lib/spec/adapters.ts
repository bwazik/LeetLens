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

export interface Adapted {
  watch: WatchEntry[];
  views: ViewSpec[];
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
  host: string,
): { pointers: Pointers; entries: WatchEntry[] } {
  const pointers: Pointers = [];
  const entries: WatchEntry[] = [];
  for (const o of overlays) {
    if (o.role === "pointer") {
      pointers.push({ name: o.label ?? o.vars[0] ?? o.var, indexSource: o.vars[0] ?? o.var });
      entries.push(o.vars[0] ?? o.var);
    } else if (o.role === "range") {
      // The array view has no range slot, so the two ends draw as two pointers.
      for (const end of o.vars) {
        pointers.push({ name: end, indexSource: end });
        entries.push(end);
      }
    } else {
      errors.push(
        host + ": the " + o.role + " overlay has no slot in the flat views yet (needs-view)",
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
  if (v.tones)
    errors.push(v.name + ": the " + v.tones + " tone rule is not available yet (needs-view)");
  const base = { id: v.name, label: v.name, source: v.name };
  switch (v.kind) {
    case "scalar":
      views.push({ kind: "scalar", ...base });
      break;
    case "array": {
      const { pointers, entries } = pointersOf(v.overlays, errors, v.name);
      watch.push(...entries);
      views.push({ kind: "array", ...base, ...(pointers.length ? { pointers } : {}) });
      break;
    }
    case "stack":
      views.push({ kind: "stack", ...base });
      break;
    case "queue":
      views.push({ kind: "queue", ...base });
      break;
    case "map":
    case "set":
      for (const o of v.overlays)
        errors.push(
          v.name + ": the " + o.role + " overlay on a " + v.kind + " has no slot yet (needs-view)",
        );
      views.push({ kind: "map", ...base, shape: v.kind === "set" ? "set" : "map" });
      break;
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { watch, views } };
}

/** Adapts every variable in watch order. One entry per name; two entries that disagree on an expression are an error. */
export function adapt(vars: ResolvedVar[]): Adaptation {
  const errors: string[] = [];
  const watch: WatchEntry[] = [];
  const views: ViewSpec[] = [];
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
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { watch, views } };
}
