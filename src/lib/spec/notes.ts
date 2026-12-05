/**
 * notes.ts - the only place sentences live.
 *
 * A beat's note has two parts, assembled by code: what changed (from events.ts,
 * so every number is read off the snapshot) and, optionally, the model's one
 * static reason with no numbers. Derived text is dry on purpose; the meaning is
 * in the reason, and richer phrasing is added here once for every problem.
 */
import type { ViewSpec } from "../plan";
import type { Step } from "../trace/values";
import { eventsFor, type Event } from "./events";

const MAX_EVENTS = 4;

export function show(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value);
  if (value === undefined) return "nothing";
  if (Array.isArray(value)) return "[" + value.map(show).join(", ") + "]";
  return String(value);
}

/** One event as one sentence. `label` turns a view id into the name on screen. */
export function sentence(event: Event, label: (view: string) => string): string {
  const name = label(event.view);
  switch (event.type) {
    case "set":
      return event.from === undefined
        ? name + " = " + show(event.to)
        : name + " " + show(event.from) + " → " + show(event.to);
    case "delta":
      return event.from === undefined
        ? name + " = " + show(event.to)
        : name + " " + show(event.from) + " → " + show(event.to);
    case "push":
      return "push " + show(event.item) + " · " + name + " is " + show(event.after);
    case "pop":
      return "pop " + show(event.item) + " · " + name + " is " + show(event.after);
    case "enqueue":
      return "enqueue " + show(event.item) + " · " + name + " is " + show(event.after);
    case "dequeue":
      return "dequeue " + show(event.item) + " · " + name + " is " + show(event.after);
    case "cell":
      return name + "[" + String(event.index) + "] = " + show(event.to);
    case "swap":
      return "swap " + name + "[" + String(event.a) + "] and " + name + "[" + String(event.b) + "]";
    case "put":
      return event.value === undefined
        ? "add " + show(event.key) + " to " + name
        : name + "[" + show(event.key) + "] = " + show(event.value);
    case "remove":
      return "remove " + show(event.key) + " from " + name;
    case "move":
      return event.from === undefined
        ? event.pointer + " at " + String(event.to)
        : event.pointer + " moves " + String(event.from) + " → " + String(event.to);
  }
}

/** What changed at this beat, as one line of text. */
export function whatChanged(prev: Step | undefined, cur: Step, views: ViewSpec[]): string {
  const labelOf = (id: string) => views.find((v) => v.id === id)?.label ?? id;
  const events = eventsFor(prev, cur, views);
  if (events.length === 0) return prev ? "Nothing drawn changes here" : "Start";
  const shown = events.slice(0, MAX_EVENTS).map((e) => sentence(e, labelOf));
  const extra = events.length - shown.length;
  const text = shown.join(", ") + (extra > 0 ? ", and " + String(extra) + " more" : "");
  return prev ? text : "Start: " + text;
}

/** what + why, sentence-cased and ended with a period. */
export function noteFor(
  prev: Step | undefined,
  cur: Step,
  views: ViewSpec[],
  why?: string,
): string {
  const what = whatChanged(prev, cur, views);
  return what + "." + (why ? " " + why : "");
}

/** The derived note for every step, using each marker's `why`. */
export function derivedNotes(
  steps: Step[],
  views: ViewSpec[],
  whys: Record<string, { why?: string }> = {},
): string[] {
  return steps.map((step, i) => noteFor(steps[i - 1], step, views, whys[step.marker]?.why));
}
