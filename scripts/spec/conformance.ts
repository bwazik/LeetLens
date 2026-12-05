/**
 * Conformance: does the spec path draw what the legacy path drew?
 *
 * For every step and every legacy view, the resolved values must equal the
 * derived ones. A legacy view with no derived view is a failure, never a skip.
 * "Resolved" means what the view reads: the source value with slot ids dropped,
 * each pointer as the cell it points at (an index outside the row is hidden, and
 * hidden is hidden whatever sentinel produced it), and the tone row.
 */
import type { Plan, ViewSpec } from "../../src/lib/plan";
import { plain } from "../../src/lib/spec/events";
import type { Step } from "../../src/lib/trace/values";

const json = (v: unknown) =>
  JSON.stringify(v, (_k, x: unknown) =>
    typeof x === "number" && !Number.isFinite(x) ? String(x) : x,
  );

/** The cell a pointer draws on, or null when it is hidden. */
export function cellOf(index: unknown, row: unknown): number | null {
  if (typeof index !== "number" || !Array.isArray(row)) return null;
  return Number.isInteger(index) && index >= 0 && index < row.length ? index : null;
}

export interface Conformance {
  ok: boolean;
  failures: string[];
  /** How many (step, view) pairs were compared. */
  compared: number;
}

export function conform(legacy: Plan, derived: Plan, ids: Record<string, string>): Conformance {
  const failures: string[] = [];
  let compared = 0;
  if (legacy.steps.length !== derived.steps.length)
    failures.push(
      "step count: legacy " +
        String(legacy.steps.length) +
        ", derived " +
        String(derived.steps.length),
    );
  const n = Math.min(legacy.steps.length, derived.steps.length);
  const fail = (step: Step, text: string) =>
    failures.length < 40 &&
    failures.push("step " + String(step.i) + " (" + step.marker + "): " + text);

  for (const view of legacy.views) {
    const mapped = ids[view.id];
    const other: ViewSpec | undefined = derived.views.find((v) => v.id === mapped);
    if (!mapped) {
      failures.push("view " + view.id + " has no mapping");
      continue;
    }
    if (!other) {
      failures.push(
        "view " + view.id + " is missing from the derived plan (expected " + mapped + ")",
      );
      continue;
    }
    if (other.kind !== view.kind)
      failures.push(
        "view " +
          view.id +
          " is a " +
          view.kind +
          " in legacy but a " +
          other.kind +
          " when derived",
      );
    for (let i = 0; i < n; i += 1) {
      const a = legacy.steps[i];
      const b = derived.steps[i];
      if (a.marker !== b.marker) fail(a, "marker " + a.marker + " vs " + b.marker);
      const av = plain(a.vars[view.source]);
      const bv = plain(b.vars[other.source]);
      compared += 1;
      if (json(av) !== json(bv))
        fail(a, view.id + " is " + json(av) + " in legacy, " + json(bv) + " derived");
      if (view.kind === "array" && other.kind === "array") {
        for (const p of view.pointers ?? []) {
          const q = (other.pointers ?? []).find((x) => x.name === p.name);
          if (!q) {
            if (i === 0)
              failures.push("view " + view.id + " pointer " + p.name + " is missing when derived");
            continue;
          }
          compared += 1;
          const pa = cellOf(plain(a.vars[p.indexSource]), av);
          const pb = cellOf(plain(b.vars[q.indexSource]), bv);
          if (pa !== pb)
            fail(
              a,
              view.id +
                " pointer " +
                p.name +
                " points at " +
                String(pa) +
                " in legacy, " +
                String(pb) +
                " derived",
            );
        }
        if (view.tonesSource) {
          compared += 1;
          const ta = plain(a.vars[view.tonesSource]);
          const tb = other.tonesSource ? plain(b.vars[other.tonesSource]) : undefined;
          if (json(ta) !== json(tb))
            fail(a, view.id + " tones are " + json(ta) + " in legacy, " + json(tb) + " derived");
        }
      }
    }
  }
  return { ok: failures.length === 0, failures, compared };
}
