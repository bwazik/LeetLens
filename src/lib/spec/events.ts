/**
 * events.ts - what changed between two beats, as a closed list.
 *
 * At each beat the tracer snapshots every watched value after the statement
 * above the marker ran. This diffs a step against the last shown one and emits
 * events from a fixed vocabulary. Every number a note says comes from here, so a
 * note cannot go stale: it is read off the same snapshot the picture is drawn
 * from. v1 covers the flat kinds, so `relink` and `union` wait for their views.
 */
import type { ViewSpec } from "../plan";
import type { Step, TaggedValue } from "../trace/values";

export type Event =
  | { type: "set"; view: string; from?: unknown; to: unknown }
  | { type: "delta"; view: string; from?: number; to: number }
  | { type: "push"; view: string; item: unknown; after: unknown[] }
  | { type: "pop"; view: string; item: unknown; after: unknown[] }
  | { type: "enqueue"; view: string; item: unknown; after: unknown[] }
  | { type: "dequeue"; view: string; item: unknown; after: unknown[] }
  | { type: "cell"; view: string; index: number; from: unknown; to: unknown }
  | { type: "swap"; view: string; a: number; b: number }
  | { type: "put"; view: string; key: unknown; value?: unknown }
  | { type: "remove"; view: string; key: unknown }
  | { type: "move"; view: string; pointer: string; from?: number; to: number };

export type EventType = Event["type"];
export const EVENT_TYPES: EventType[] = [
  "set",
  "delta",
  "push",
  "pop",
  "enqueue",
  "dequeue",
  "cell",
  "swap",
  "put",
  "remove",
  "move",
];

/** A recorded value as plain data: tags and slot ids dropped. NaN and the infinities stay numbers. */
export function plain(v: TaggedValue | undefined): unknown {
  if (!v) return undefined;
  switch (v.t) {
    case "num":
    case "str":
    case "bool":
      return v.v;
    case "null":
      return null;
    case "undef":
      return undefined;
    case "nan":
      return NaN;
    case "inf":
      return v.v * Infinity;
    case "arr":
    case "set":
      return v.items.map(plain);
    case "map":
      return v.entries.map(([k, val]) => [plain(k), plain(val)]);
    case "obj":
      return v.entries.map(([k, val]) => [k, plain(val)]);
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const isIndex = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function valueEvents(view: ViewSpec, prev: Step | undefined, cur: Step): Event[] {
  const id = view.id;
  const now = plain(cur.vars[view.source]);
  const before = prev ? plain(prev.vars[view.source]) : undefined;
  if (prev && same(before, now)) return [];

  if (view.kind === "scalar") {
    if (typeof now === "number" && (before === undefined || typeof before === "number") && prev)
      return [{ type: "delta", view: id, from: before as number | undefined, to: now }];
    return [{ type: "set", view: id, from: prev ? before : undefined, to: now }];
  }
  if (!Array.isArray(now)) return [{ type: "set", view: id, from: before, to: now }];
  const was = Array.isArray(before) ? before : [];
  const items = now as unknown[];

  if (view.kind === "stack") {
    if (!prev) return [];
    if (items.length === was.length + 1 && same(items.slice(0, was.length), was))
      return [{ type: "push", view: id, item: items[items.length - 1], after: items }];
    if (items.length === was.length - 1 && same(was.slice(0, items.length), items))
      return [{ type: "pop", view: id, item: was[was.length - 1], after: items }];
  }
  if (view.kind === "queue") {
    if (!prev) return [];
    if (items.length === was.length + 1 && same(items.slice(0, was.length), was))
      return [{ type: "enqueue", view: id, item: items[items.length - 1], after: items }];
    if (items.length === was.length - 1 && same(was.slice(1), items))
      return [{ type: "dequeue", view: id, item: was[0], after: items }];
  }
  if (view.kind === "array") {
    if (!prev || items.length !== was.length)
      return prev ? [{ type: "set", view: id, from: was, to: items }] : [];
    const at = items.map((x, i) => i).filter((i) => !same(items[i], was[i]));
    if (at.length === 2 && same(items[at[0]], was[at[1]]) && same(items[at[1]], was[at[0]]))
      return [{ type: "swap", view: id, a: at[0], b: at[1] }];
    return at.map((i) => ({
      type: "cell" as const,
      view: id,
      index: i,
      from: was[i],
      to: items[i],
    }));
  }
  if (view.kind === "map") {
    if (!prev) return [];
    const isSet = view.shape === "set";
    const keyOf = (e: unknown) => (isSet ? e : (e as unknown[])[0]);
    const valOf = (e: unknown) => (isSet ? undefined : (e as unknown[])[1]);
    const out: Event[] = [];
    for (const e of items) {
      const old = was.find((w) => same(keyOf(w), keyOf(e)));
      if (!old || !same(valOf(old), valOf(e)))
        out.push({ type: "put", view: id, key: keyOf(e), value: valOf(e) });
    }
    for (const w of was)
      if (!items.some((e) => same(keyOf(e), keyOf(w))))
        out.push({ type: "remove", view: id, key: keyOf(w) });
    return out;
  }
  return [{ type: "set", view: id, from: before, to: now }];
}

/** Pointers named on an array view move when their index source changes. */
function pointerEvents(
  view: ViewSpec,
  prev: Step | undefined,
  cur: Step,
  reported: Set<string>,
): Event[] {
  if (view.kind !== "array" || !view.pointers) return [];
  const out: Event[] = [];
  for (const p of view.pointers) {
    const to = plain(cur.vars[p.indexSource]);
    const from = prev ? plain(prev.vars[p.indexSource]) : undefined;
    if (prev && same(from, to)) continue;
    // Two overlays that move the same way (one variable drawn on two views,
    // each clamped on its own) are one move: say it once.
    const key = p.name + "|" + String(from) + "|" + String(to);
    if (reported.has(key)) continue;
    reported.add(key);
    if (isIndex(to))
      out.push({
        type: "move",
        view: view.id,
        pointer: p.name,
        from: isIndex(from) ? from : undefined,
        to,
      });
  }
  return out;
}

/** The events of one beat. A source that a pointer reads is reported as a move, not also as a change of value. */
export function eventsFor(prev: Step | undefined, cur: Step, views: ViewSpec[]): Event[] {
  const pointerSources = new Set(
    views.flatMap((v) => (v.kind === "array" ? (v.pointers ?? []).map((p) => p.indexSource) : [])),
  );
  const out: Event[] = [];
  const reported = new Set<string>();
  for (const view of views) {
    if (view.kind === "scalar" && pointerSources.has(view.source)) continue;
    out.push(...valueEvents(view, prev, cur), ...pointerEvents(view, prev, cur, reported));
  }
  return out;
}
