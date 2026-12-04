/**
 * The slot table: for the view kinds that take one list, one map or one value, what
 * each slot of the view is and which kind of trace variable may fill it. A proposal
 * declares its trace variables with a type and wires each view slot to one of them;
 * `checkViews` rejects a wrong wiring naming the exact slot, and `viewsFile` writes
 * views.ts from the declaration, so the model never hand-writes a view.
 *
 * Read off `ViewSpec` in src/lib/plan.ts. tree, graph, groups, trie, heap and linked
 * take several parallel lists and stay on the old path: a proposal that uses one of
 * them is not held to this table.
 */
import { z } from "zod";

export const VAR_TYPES = ["int", "text", "ints", "texts", "map", "set", "cells", "states"] as const;
export type VarType = (typeof VAR_TYPES)[number];

export const VAR_NOTES: Record<VarType, string> = {
  int: "one whole number (an index, a count, a total)",
  text: "one string",
  ints: "a list of numbers",
  texts: "a list of strings",
  map: "a JavaScript Map",
  set: "a JavaScript Set",
  cells: "ONE flat list of cell values in row-major order (never a list of rows)",
  states: "a list of state words, one per cell, same length as the cells",
};

export const SLOT_KINDS = ["array", "grid", "map", "scalar", "stack", "queue"] as const;
export type SlotKind = (typeof SLOT_KINDS)[number];

/** Slot name to the variable types it accepts. `source` is on every kind. */
export const SLOTS: Record<SlotKind, Record<string, readonly VarType[]>> = {
  array: { source: ["ints", "texts"], pointers: ["int"] },
  grid: { source: ["cells"], columns: ["int"], states: ["states", "texts"] },
  map: { source: ["map", "set"] },
  scalar: { source: ["int", "text"] },
  stack: { source: ["texts", "ints"] },
  queue: { source: ["ints", "texts"] },
};

const name = z.string().regex(/^[a-z][A-Za-z0-9]*$/, "use a camelCase name like windowStart");

export const VarDecl = z.object({ name, type: z.enum(VAR_TYPES) }).strict();

export const ViewDecl = z
  .object({
    id: name,
    kind: z.enum(SLOT_KINDS),
    label: z.string().min(1).max(40),
    /** The trace variable the view draws. */
    source: name,
    /** grid: the variable holding the column count. */
    columns: name.optional(),
    /** grid: the variable holding one state word per cell. */
    states: name.optional(),
    /** array: named pointers, each an index variable. */
    pointers: z
      .array(z.object({ name, var: name }).strict())
      .max(3)
      .optional(),
  })
  .strict();

export type VarDecl = z.infer<typeof VarDecl>;
export type ViewDecl = z.infer<typeof ViewDecl>;

export function inScope(kinds: string[]): boolean {
  return (
    kinds.length > 0 && kinds.every((kind) => (SLOT_KINDS as readonly string[]).includes(kind))
  );
}

/** Every wiring mistake in one approach's declaration, each naming the exact slot. */
export function checkViews(
  id: string,
  vars: VarDecl[],
  views: ViewDecl[],
  state: Array<{ name: string; view: string }>,
): string[] {
  const problems: string[] = [];
  const typeOf = new Map(vars.map((entry) => [entry.name, entry.type]));
  if (typeOf.size !== vars.length) problems.push(id + ": vars names must be distinct");
  if (new Set(views.map((view) => view.id)).size !== views.length)
    problems.push(id + ": view ids must be distinct");
  const slot = (
    view: ViewDecl,
    slotName: string,
    varName: string | undefined,
    required: boolean,
  ) => {
    const accepts = SLOTS[view.kind][slotName];
    if (accepts === undefined) {
      if (varName !== undefined)
        problems.push(
          id +
            ": view `" +
            view.id +
            "` is a " +
            view.kind +
            ", which has no slot `" +
            slotName +
            "`",
        );
      return;
    }
    if (varName === undefined) {
      if (required)
        problems.push(
          id +
            ": view `" +
            view.id +
            "` slot `" +
            slotName +
            "` is empty; it needs a variable of type " +
            accepts.join(" or "),
        );
      return;
    }
    const type = typeOf.get(varName);
    if (type === undefined) {
      problems.push(
        id +
          ": view `" +
          view.id +
          "` slot `" +
          slotName +
          "` names `" +
          varName +
          "`, which is not declared in vars",
      );
    } else if (!accepts.includes(type)) {
      problems.push(
        id +
          ": view `" +
          view.id +
          "` slot `" +
          slotName +
          "` is " +
          varName +
          " of type " +
          type +
          ", but a " +
          view.kind +
          " view takes one of these types in that slot: " +
          accepts.join(", ") +
          "; declare `" +
          varName +
          "` with one of them",
      );
    }
  };
  for (const view of views) {
    slot(view, "source", view.source, true);
    slot(view, "columns", view.columns, view.kind === "grid");
    slot(view, "states", view.states, view.kind === "grid");
    for (const pointer of view.pointers ?? []) slot(view, "pointers", pointer.var, true);
  }
  for (const entry of state) {
    const drawn = views.some((view) => view.source === entry.name);
    if (!drawn)
      problems.push(
        id + ": state `" + entry.name + "` is kept by the walk but no view has it as its source",
      );
  }
  return problems;
}

const q = (text: string): string => JSON.stringify(text);

/** views.ts, written from the declaration: the first view is the canvas, the rest sit in at most two panels. */
export function viewsFile(vars: VarDecl[], views: ViewDecl[]): string {
  const typeOf = new Map(vars.map((entry) => [entry.name, entry.type]));
  const lines = views.map((view) => {
    const parts = [
      "kind: " + q(view.kind),
      "id: " + q(view.id),
      "label: " + q(view.label),
      "source: " + q(view.source),
    ];
    if (view.kind === "grid") {
      parts.push(
        "columnsSource: " + q(view.columns ?? ""),
        "statesSource: " + q(view.states ?? ""),
      );
    }
    if (view.kind === "array" && view.pointers && view.pointers.length > 0) {
      parts.push(
        "pointers: [" +
          view.pointers
            .map((p) => "{ name: " + q(p.name) + ", indexSource: " + q(p.var) + " }")
            .join(", ") +
          "]",
      );
    }
    if (view.kind === "map")
      parts.push("shape: " + q(typeOf.get(view.source) === "set" ? "set" : "map"));
    return "  { " + parts.join(", ") + " },";
  });
  const rest = views.slice(1).map((view) => view.id);
  const panels: string[] = [];
  for (let at = 0; at < rest.length; at += 2) {
    panels.push(
      "{ id: " +
        q(at === 0 ? "rail" : "rail" + String(at / 2 + 1)) +
        ", views: " +
        JSON.stringify(rest.slice(at, at + 2)) +
        " }",
    );
  }
  return [
    'import type { PlanLayout, ViewSpec } from "../../lib/plan";',
    "",
    "/** Written by the pipeline from the proposal's declared views; the model does not edit it. */",
    "export const VIEWS: ViewSpec[] = [",
    ...lines,
    "];",
    "",
    "export const LAYOUT: PlanLayout = {",
    "  canvas: " + q(views[0]?.id ?? "") + ",",
    panels.length > 0 ? "  panels: [" + panels.join(", ") + "]," : "",
    "};",
    "",
  ].join("\n");
}
