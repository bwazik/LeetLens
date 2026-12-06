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

export function show(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value);
  if (value === undefined) return "nothing";
  if (Array.isArray(value)) return "[" + value.map(show).join(", ") + "]";
  return String(value);
}

/**
 * A view's title as a sentence names it: "Max Area" is "max area", so a note
 * does not capitalise mid-sentence. A title with an acronym ("DP table") keeps
 * its capitals.
 */
export function inSentence(label: string): string {
  return /[A-Z]{2}/.test(label) ? label : label.toLowerCase();
}

/** One event as one sentence. `label` turns a view id into the name the sentence uses: the title on screen. */
export function sentence(event: Event, label: (view: string) => string): string {
  const name = label(event.view);
  // An empty container reads as "empty stack", never as "[]": the hole rule reads an
  // empty bracket as a value that never arrived, and a stack that has just emptied is
  // a real value.
  const change = (from: unknown, to: unknown): string => {
    const before = show(from as never);
    const after = show(to as never);
    const left = before === "[]" || before === "{}" ? "empty " + name : name + " " + before;
    const right = after === "[]" || after === "{}" ? "empty " + name : after;
    return left + " → " + right;
  };
  switch (event.type) {
    case "set":
      return event.from === undefined
        ? name + " = " + show(event.to)
        : change(event.from, event.to);
    case "delta":
      return event.from === undefined
        ? name + " = " + show(event.to)
        : change(event.from, event.to);
    // The structure's new contents are drawn, so they are not repeated: the
    // sentence says what went in or out, and of which structure.
    case "push":
      return "push " + show(event.item) + " onto " + name;
    case "pop":
      return "pop " + show(event.item) + " off " + name;
    case "enqueue":
      return "enqueue " + show(event.item) + " onto " + name;
    case "dequeue":
      return "dequeue " + show(event.item) + " off " + name;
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

/**
 * What changed at this beat, as one line of text. A pointer move is left out
 * because the pointer is drawn on its cell; `withMoves` puts them back, for a
 * beat that would otherwise say nothing.
 */
export function whatChanged(
  prev: Step | undefined,
  cur: Step,
  views: ViewSpec[],
  withMoves = true,
): string {
  const events = eventsFor(prev, cur, views).filter((e) => withMoves || e.type !== "move");
  const labelOf = (id: string) => inSentence(views.find((v) => v.id === id)?.label ?? id);
  // Every change is named. A count of the ones left out would be a shrug.
  const text = events.map((e) => sentence(e, labelOf)).join(", ");
  return text === "" ? "" : prev ? text : "Start: " + text;
}

/**
 * What changed, then the model's reason. Each clause adds something the picture
 * does not show: pointer moves and the contents of a structure that was just
 * pushed to are drawn, so they are left out. A beat with nothing else to say
 * falls back to the reason alone, then to the moves, then to a plain line.
 */
export function noteFor(
  prev: Step | undefined,
  cur: Step,
  views: ViewSpec[],
  why?: string,
  detail?: string,
): string {
  const what = whatChanged(prev, cur, views, false);
  const more = detail ? detail + "." + (why ? " " + why : "") : why;
  if (what) return what + "." + (more ? " " + more : "");
  if (more) return more;
  const moves = whatChanged(prev, cur, views, true);
  if (moves) return moves + ".";
  return prev ? "Nothing drawn changes here." : "Start.";
}

/**
 * A detail template filled from the step's tracked values. Every name must have a
 * scalar recorded at this step; otherwise there is no detail, never a made-up one.
 */
export function fillDetail(template: string, vars: Step["vars"]): string | undefined {
  let ok = true;
  const text = template.replace(/\{([A-Za-z_$][A-Za-z0-9_$]*)\}/g, (_w, name: string) => {
    const v = vars[name];
    if (!v || (v.t !== "num" && v.t !== "str")) {
      ok = false;
      return "";
    }
    return String(v.v);
  });
  return ok ? text : undefined;
}

/** The derived note for every step, using each marker's `why` and `detail`. */
export function derivedNotes(
  steps: Step[],
  views: ViewSpec[],
  whys: Record<string, { why?: string; detail?: string }> = {},
): string[] {
  return steps.map((step, i) => {
    const d = whys[step.marker]?.detail;
    return noteFor(
      steps[i - 1],
      step,
      views,
      whys[step.marker]?.why,
      d ? fillDetail(d, step.vars) : undefined,
    );
  });
}
