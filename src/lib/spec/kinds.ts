/**
 * kinds.ts - what a watched variable is, and what may be hung on it.
 *
 * One declaration per structure. Auxiliary state arrives as overlays by role,
 * never as a parallel list. A kind is inferred from the recorded value shape, or
 * forced with `as` where the shape cannot tell (a stack is an array; so is a
 * queue). `as` is checked against what was actually recorded, so a flat array
 * cannot be declared a grid. v1 is the flat kinds: scalar, array, stack, queue,
 * map and set. Everything else answers `needs-view` and the problem stays legacy.
 */
import type { TaggedValue } from "../trace/values";
import {
  AS_KINDS,
  ROLES,
  TONE_RULES,
  type AsKind,
  type Overlay,
  type Role,
  type Watch,
  type WatchObject,
} from "./schema";

export type Kind = "scalar" | "array" | "stack" | "queue" | "map" | "set";

export interface KindInfo {
  /** The ViewSpec kind that draws it. */
  view: "scalar" | "array" | "stack" | "queue" | "map";
  /** Recorded value tags it can be (the first non-empty recording decides). */
  tags: TaggedValue["t"][];
  /** Overlay roles it takes in v1. */
  roles: Role[];
  /** Whether a tone rule may be named. */
  tones: boolean;
  /** Inferred from the shape, or only through `as`. */
  needsAs: boolean;
}

export const KINDS: Record<Kind, KindInfo> = {
  scalar: {
    view: "scalar",
    tags: ["num", "str", "bool", "nan", "inf"],
    roles: [],
    tones: false,
    needsAs: false,
  },
  array: {
    view: "array",
    tags: ["arr"],
    roles: ["pointer", "range", "visited"],
    tones: true,
    needsAs: false,
  },
  stack: { view: "stack", tags: ["arr"], roles: [], tones: false, needsAs: true },
  queue: { view: "queue", tags: ["arr"], roles: [], tones: false, needsAs: true },
  map: { view: "map", tags: ["map", "obj"], roles: ["current"], tones: false, needsAs: false },
  set: { view: "map", tags: ["set"], roles: [], tones: false, needsAs: false },
};

/** Roles that exist in the schema but whose views are not built yet. */
const LATER_ROLES: Role[] = ROLES.filter(
  (r) => !Object.values(KINDS).some((k) => k.roles.includes(r)),
);

export interface ResolvedOverlay extends Overlay {
  /** For a range, the two variable names. */
  vars: string[];
}

export interface ResolvedVar {
  name: string;
  kind: Kind;
  view: KindInfo["view"];
  overlays: ResolvedOverlay[];
  expr?: string;
  tones?: (typeof TONE_RULES)[number];
  /** The title over the view. */
  label: string;
  emphasis?: boolean;
  hint?: string;
}

/** "maxArea" to "Max area", "index_stack" to "Index stack": the title a variable gets when the spec gives none. */
export function humanize(name: string): string {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_$]+/g, " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export type Resolution = { ok: true; value: ResolvedVar } | { ok: false; errors: string[] };

/** What was recorded for each name over the run, in beat order. A missing name was never recorded. */
export type Observed = Record<string, TaggedValue[]>;

const EMPTY: TaggedValue["t"][] = ["undef", "null"];

/** The first recording that says something: not undefined, not null. */
export function firstReal(values: TaggedValue[] | undefined): TaggedValue | undefined {
  return values?.find((v) => !EMPTY.includes(v.t));
}

function itemsAreFlat(value: TaggedValue): boolean {
  if (value.t !== "arr" && value.t !== "set") return true;
  return value.items.every((i) => i.t !== "arr" && i.t !== "map" && i.t !== "set" && i.t !== "obj");
}

/** The kind a recorded value implies, or null when v1 has no view for it. */
export function inferKind(value: TaggedValue | undefined): Kind | null {
  if (!value) return null;
  switch (value.t) {
    case "num":
    case "str":
    case "bool":
    case "nan":
    case "inf":
      return "scalar";
    case "arr":
      return itemsAreFlat(value) ? "array" : null;
    case "set":
      return itemsAreFlat(value) ? "set" : null;
    case "map":
    case "obj":
      return "map";
    default:
      return null;
  }
}

function describe(value: TaggedValue | undefined): string {
  if (!value) return "never recorded a value";
  if (value.t === "arr" && !itemsAreFlat(value)) return "a nested array (a grid; not in v1)";
  if (value.t === "arr") return "a flat array";
  return "a " + value.t;
}

const nameOf = (watch: Watch) => (typeof watch === "string" ? watch : watch.name);

/** Checks one overlay against its host kind and what was recorded for its variable(s). */
function resolveOverlay(
  watch: string,
  host: Kind,
  overlay: Overlay,
  observed: Observed,
  errors: string[],
): ResolvedOverlay {
  const where = watch + " overlay " + overlay.role + " " + overlay.var;
  const info = KINDS[host];
  if (LATER_ROLES.includes(overlay.role))
    errors.push(
      where +
        ": the " +
        overlay.role +
        " overlay has no view yet (needs-view); the roles in v1 are " +
        [...new Set(Object.values(KINDS).flatMap((k) => k.roles))].join(", "),
    );
  else if (!info.roles.includes(overlay.role))
    errors.push(
      where +
        ": a " +
        host +
        " takes " +
        (info.roles.length ? info.roles.join(", ") : "no") +
        " overlays, not " +
        overlay.role,
    );
  if (overlay.clamp && overlay.role !== "pointer")
    errors.push(where + ": clamp belongs to a pointer");
  const vars =
    overlay.role === "range" ? overlay.var.split(",").map((v) => v.trim()) : [overlay.var];
  if (overlay.role === "range" && vars.length !== 2)
    errors.push(where + ': a range names two variables, like "lo,hi"');
  for (const v of vars) {
    if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(v)) {
      errors.push(where + ": " + JSON.stringify(v) + " is not a variable name");
      continue;
    }
    const first = firstReal(observed[v]);
    if (overlay.role === "pointer" || overlay.role === "range" || overlay.role === "current") {
      if (host === "map" && overlay.role === "current") continue; // a key, any scalar
      if (first && first.t !== "num")
        errors.push(where + ": " + v + " holds " + describe(first) + ", an index must be a number");
    } else if (overlay.role === "visited") {
      const ok =
        first &&
        (first.t === "set" || (first.t === "arr" && first.items.every((i) => i.t === "bool")));
      if (first && !ok)
        errors.push(
          where + ": " + v + " holds " + describe(first) + ", visited needs a bool array or a set",
        );
    }
  }
  return { ...overlay, vars };
}

/** One watch entry against what was recorded: the kind, the overlays, or the errors that name what is allowed. */
export function resolveWatch(watch: Watch, observed: Observed): Resolution {
  const name = nameOf(watch);
  const object: Partial<WatchObject> = typeof watch === "string" ? {} : watch;
  const errors: string[] = [];
  const first = firstReal(observed[name]);
  const inferred = inferKind(first);
  let kind: Kind | null = inferred;

  if (!observed[name] || observed[name].length === 0) {
    errors.push(
      name + " was never recorded: is it declared in the function and reached by a marker?",
    );
  } else if (object.as) {
    const as: AsKind = object.as;
    const info = KINDS[as];
    if (!first)
      errors.push(name + " is only ever undefined or null, so as: " + as + " cannot be checked");
    else if (!info.tags.includes(first.t))
      errors.push(
        name +
          " is " +
          describe(first) +
          ", which cannot be as: " +
          as +
          ". as: " +
          as +
          " needs " +
          info.tags.join(" or ") +
          "; the choices are " +
          AS_KINDS.join(", "),
      );
    else if (!itemsAreFlat(first))
      errors.push(name + " is a nested array; a grid view is not in v1 (needs-view)");
    else kind = as;
  } else if (inferred === null) {
    errors.push(
      name +
        " is " +
        describe(first) +
        ": there is no v1 view for it (needs-view). " +
        (first?.t === "arr" ? "A flat array of numbers or strings is an array." : ""),
    );
  }

  if (object.expr && !object.expr.trim()) errors.push(name + ": expr is empty");
  if (object.hint && kind === "array")
    errors.push(name + ": an array view has no hint slot; drop the hint");
  if (object.emphasis && kind && kind !== "scalar")
    errors.push(name + ": emphasis belongs to a scalar, not a " + kind);
  if (object.tones && kind && !KINDS[kind].tones)
    errors.push(name + ": tones belong to an array, not a " + kind);

  if (!kind || errors.length > 0) return { ok: false, errors };
  const overlays = (object.overlays ?? []).map((o) =>
    resolveOverlay(name, kind, o, observed, errors),
  );
  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      name,
      kind,
      view: KINDS[kind].view,
      overlays,
      expr: object.expr,
      tones: object.tones,
      label: object.label ?? humanize(name),
      ...(object.emphasis ? { emphasis: true } : {}),
      ...(object.hint ? { hint: object.hint } : {}),
    },
  };
}
