/**
 * values.ts - the recorded shape, and the recorder that produces it.
 *
 * A plan decides presentation. This module only records what actually happened
 * when the code ran: line, marker, note (placeholders already filled from
 * measured values) and a JSON-safe snapshot of the variables. It also knows how
 * to render one of those values as text, which the notes and the views use.
 *
 * No React here, so a trace can be produced in a worker, in a test, or on a
 * server, and shipped to the viewer as plain data.
 */

export type TaggedValue =
  | { t: "num"; v: number }
  | { t: "str"; v: string }
  | { t: "bool"; v: boolean }
  | { t: "null" }
  | { t: "undef" }
  | { t: "nan" }
  | { t: "inf"; v: 1 | -1 }
  | { t: "arr"; id: string; items: TaggedValue[] }
  | { t: "map"; id: string; entries: Array<[TaggedValue, TaggedValue]> }
  | { t: "set"; id: string; items: TaggedValue[] }
  | { t: "obj"; id: string; entries: Array<[string, TaggedValue]> };

export interface Step {
  /** Position in the trace, 0-based. */
  i: number;
  /** 1-based line in the plan's code array. */
  line: number;
  /** Short machine name for what happened, e.g. "push-count". */
  marker: string;
  /** Human sentence, already filled from measured state. */
  note: string;
  vars: Record<string, TaggedValue>;
}

export interface Trace {
  code: string[];
  meta: { title: string; input: string; result: string };
  steps: Step[];
}

const MAX_DEPTH = 6;

/** Text form of a tagged value. Used to fill note placeholders. */
export function renderValue(v: TaggedValue): string {
  switch (v.t) {
    case "num":
      return String(v.v);
    case "str":
      return v.v;
    case "bool":
      return String(v.v);
    case "null":
      return "null";
    case "undef":
      return "undefined";
    case "nan":
      return "NaN";
    case "inf":
      return v.v > 0 ? "Infinity" : "-Infinity";
    case "arr":
      return "[" + v.items.map(renderValue).join(", ") + "]";
    case "set":
      return "{" + v.items.map(renderValue).join(", ") + "}";
    case "map":
      return (
        "{" +
        v.entries.map(([k, val]) => renderValue(k) + " => " + renderValue(val)).join(", ") +
        "}"
      );
    case "obj":
      return "{" + v.entries.map(([k, val]) => k + ": " + renderValue(val)).join(", ") + "}";
  }
}

/**
 * Replace {name} with the measured value of that variable. {name|word} adds the
 * word after the value and pluralises it with an s unless the value is 1, so a
 * note never says "1 islands".
 */
export function fillNote(template: string, vars: Record<string, TaggedValue>): string {
  return template.replace(/\{(\w+)(?:\|([^{}|]+))?\}/g, (whole, name: string, word?: string) => {
    if (!Object.prototype.hasOwnProperty.call(vars, name)) return whole;
    const text = renderValue(vars[name]);
    if (word === undefined) return text;
    return text + " " + (text === "1" ? word : word + "s");
  });
}

export interface ViewItem {
  id: string;
  value: string | number;
}

/** What gives an item its identity: its position, or its own text. */
export type ViewIdentity = "slot" | "value";

/**
 * The smallest thing a view can draw as a node.
 *
 * Deliberately three fields: an identity, a label, and what to say under it. A
 * map entry, a set member and (later) a graph vertex all fit, so a new view can
 * be written against this instead of inventing its own node shape.
 */
export interface ViewNode {
  id: string;
  label: string;
  detail?: string;
  /** A name the view may colour by: "hit", "fresh", "done". */
  state?: string;
}

function inlineValue(v: TaggedValue | null | undefined): string | number {
  // A recorded array can reach a view with a hole in it: an array built by
  // writing from the far end (`res[res.length - 1] = ...`) has no entries at the
  // start, and the plan crosses the server/client boundary as plain JSON, where
  // a hole arrives as null. Both draw as an empty cell, never as a crash.
  if (v === null || v === undefined) return "";
  return v.t === "num" ? v.v : renderValue(v);
}

/**
 * Turn a measured array (or Set) into rows a view can render.
 *
 * Primitive elements have no identity of their own, so the id is
 * "<collection id>:<index>". That is stable while elements only change at the
 * end - the case for a stack, or for an array walked with an index. A list whose
 * elements move (a queue that dequeues) names a parallel array of ids instead,
 * through the view's `idsSource`.
 */
export function toItems(v: TaggedValue | undefined, identity: ViewIdentity = "slot"): ViewItem[] {
  if (!v) return [];
  if (v.t === "arr" || v.t === "set") {
    // Array.from, not map: map skips holes, so a sparse array would come back
    // short and every cell after the hole would sit one slot left of its index.
    return Array.from(v.items, (item, idx) => {
      const value = inlineValue(item);
      return {
        id: v.id + (identity === "value" ? ":v:" : ":") + (identity === "value" ? value : String(idx)),
        value,
      };
    });
  }
  return [];
}

/**
 * Turn a measured Map or Set into nodes a view can draw.
 *
 * The id is the entry's own key or member, so a node keeps its identity when
 * the collection is reordered or a key is replaced: for these two shapes the
 * value is the identity, which is why this does not use the slot rule.
 */
export function toNodes(v: TaggedValue | undefined, state?: TaggedValue): ViewNode[] {
  if (!v) return [];
  const states =
    state && state.t === "arr"
      ? Array.from(state.items, (item) =>
          item === null || item === undefined ? "" : renderValue(item),
        )
      : [];
  if (v.t === "set") {
    return v.items.map((item, index) => ({
      id: v.id + ":v:" + renderValue(item),
      label: renderValue(item),
      state: states[index],
    }));
  }
  if (v.t === "map") {
    return v.entries.map(([key, val], index) => ({
      id: v.id + ":k:" + renderValue(key),
      label: renderValue(key),
      detail: renderValue(val),
      state: states[index],
    }));
  }
  return [];
}

export class Recorder {
  private readonly steps: Step[] = [];

  constructor(private readonly opts: { title: string; code: string[]; input: string }) {}

  /**
   * Record a value as it sits in the snapshot.
   *
   * A container's id is the slot it was pushed into - the variable's name, then
   * one segment per step down - so the id is decided by the tracer at the moment
   * it records the value, not by the identity of the object in memory. Two
   * things follow. A source and an input always produce the same ids, whatever
   * order the objects were created in, which is what makes a stored trace
   * comparable. And an array rebuilt on every beat (a watch expression, a
   * `map`) keeps its id without the recorder having to hold on to the old
   * object or write into it: the slot is the same slot, so the id is the same
   * id.
   */
  tag(value: unknown, path: string, depth = 0, seen: Set<object> = new Set()): TaggedValue {
    if (value === null) return { t: "null" };
    if (value === undefined) return { t: "undef" };
    const ty = typeof value;
    if (ty === "number") {
      const n = value as number;
      if (Number.isNaN(n)) return { t: "nan" };
      if (!Number.isFinite(n)) return { t: "inf", v: n > 0 ? 1 : -1 };
      return { t: "num", v: n };
    }
    if (ty === "string") return { t: "str", v: value as string };
    if (ty === "boolean") return { t: "bool", v: value as boolean };
    if (ty === "bigint") return { t: "num", v: Number(value) };
    if (ty === "function") return { t: "str", v: "[function]" };
    if (ty === "symbol") return { t: "str", v: String(value) };

    const obj = value as object;
    if (seen.has(obj)) return { t: "str", v: "[cycle]" };
    if (depth >= MAX_DEPTH) return { t: "str", v: "[deep]" };
    const next = new Set(seen);
    next.add(obj);

    if (Array.isArray(obj)) {
      return {
        t: "arr",
        id: path,
        items: obj.map((x, index) => this.tag(x, path + "." + String(index), depth + 1, next)),
      };
    }
    if (obj instanceof Map) {
      const entries: Array<[TaggedValue, TaggedValue]> = [];
      let index = 0;
      obj.forEach((val, key) => {
        const at = path + "." + String(index);
        entries.push([
          this.tag(key, at + ".k", depth + 1, next),
          this.tag(val, at + ".v", depth + 1, next),
        ]);
        index += 1;
      });
      return { t: "map", id: path, entries };
    }
    if (obj instanceof Set) {
      const items: TaggedValue[] = [];
      let index = 0;
      obj.forEach((val) => {
        items.push(this.tag(val, path + "." + String(index), depth + 1, next));
        index += 1;
      });
      return { t: "set", id: path, items };
    }
    const entries: Array<[string, TaggedValue]> = Object.keys(obj).map((k) => [
      k,
      this.tag((obj as Record<string, unknown>)[k], path + "." + k, depth + 1, next),
    ]);
    return { t: "obj", id: path, entries };
  }

  /**
   * Record one step. Call it after the state changed, so the note describes
   * the state the viewer is about to see.
   */
  step(line: number, marker: string, note: string, vars: Record<string, unknown> = {}): void {
    const tagged: Record<string, TaggedValue> = {};
    for (const key of Object.keys(vars)) tagged[key] = this.tag(vars[key], key);
    this.steps.push({
      i: this.steps.length,
      line,
      marker,
      note: fillNote(note, tagged),
      vars: tagged,
    });
  }

  finish(result: string): Trace {
    return {
      code: this.opts.code,
      meta: { title: this.opts.title, input: this.opts.input, result },
      steps: this.steps,
    };
  }
}
