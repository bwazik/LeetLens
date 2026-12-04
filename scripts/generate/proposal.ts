/**
 * What the model may say in its first step: one to three approaches, each tied
 * to views that exist, or a plain statement that no existing view fits. Anything
 * else is rejected before a person sees it.
 */
import { z } from "zod";
import { STRUCTURE_KINDS } from "../../src/lib/demo";
import { Examples } from "./examples";
import { PATTERNS } from "../../src/demos/patterns";
import { SLOT_KINDS, VarDecl, ViewDecl, checkViews, inScope } from "./slots";
import { MAX_BEATS, MIN_BEATS, VIEW_KINDS, VIEWS_FOR_STRUCTURE, requiredStructures } from "./menu";

const kebab = z
  .string()
  .regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/, "use kebab-case, e.g. two-pointers");
const view = z.enum(VIEW_KINDS);

/** One structure the approach keeps, and the view kind that draws it. */
const stateEntry = z
  .object({
    /** The WATCH name it will be recorded under, camelCase. */
    name: z.string().regex(/^[a-z][A-Za-z0-9]*$/, "use a camelCase name like waiting"),
    kind: z.enum(STRUCTURE_KINDS),
    /** The view kind that draws it: the one that fits, not a convenient one. */
    view: view,
  })
  .strict();

const ApproachShape = z
  .object({
    id: kebab,
    label: z.string().min(3).max(60),
    /** One or two sentences: what the algorithm does and its cost. */
    summary: z.string().min(10).max(300),
    /** What the viewer watches happen, in one sentence. */
    walk: z.string().min(10).max(300),
    /** The large view the walk is drawn on. */
    canvas: view,
    /** Small views in the rail, at most two panels of one or two views each. */
    rail: z.array(view).max(4),
    /**
     * Every structure the walk reads or writes, and the view that draws it. The
     * technique's own structures belong here: a stack approach without its stack
     * is a picture with a hole in it.
     */
    state: z.array(stateEntry).min(1).max(6),
    beats: z.number().int().min(MIN_BEATS).max(MAX_BEATS),
    /**
     * The trace variables the walk records, each with a type, and the views that draw
     * them, each slot wired to a variable of the type it needs. Required when every
     * view is one of ${SLOT_KINDS.join(", ")}; the other kinds stay on the old path.
     */
    vars: z.array(VarDecl).min(1).max(12).optional(),
    views: z.array(ViewDecl).min(1).max(5).optional(),
  })
  .strict();

/** When views are declared, the canvas and rail are read off them, so they cannot disagree. */
export const ApproachProposal = z.preprocess((raw) => {
  if (typeof raw !== "object" || raw === null) return raw;
  const object = raw as Record<string, unknown>;
  const views = object.views;
  if (!Array.isArray(views) || views.length === 0) return raw;
  const declared = views as Array<{ kind?: unknown; source?: unknown }>;
  const kinds = declared.map((entry) => entry.kind);
  // The view of each kept structure is the view that draws it, so the model does not
  // write it a second time (writing it twice is where the two copies disagreed).
  const state = Array.isArray(object.state)
    ? (object.state as Array<Record<string, unknown>>).map((entry) => {
        const drawn = declared.find((v) => v.source === entry.name);
        if (drawn) return { ...entry, view: drawn.kind };
        // No view draws it: checkProposal says so by name. Give the field a legal value
        // so the schema does not stop first with a bare "Invalid option".
        return (VIEW_KINDS as readonly string[]).includes(String(entry.view))
          ? entry
          : { ...entry, view: "scalar" };
      })
    : object.state;
  return {
    ...object,
    state,
    ...(object.canvas === undefined ? { canvas: kinds[0], rail: kinds.slice(1) } : {}),
  };
}, ApproachShape);

export type ApproachProposal = z.infer<typeof ApproachShape>;

export const Proposal = z.discriminatedUnion("status", [
  z
    .object({
      status: z.literal("proposal"),
      approaches: z.array(ApproachProposal).min(1).max(3),
      /** The pattern the problem registers under, e.g. "Dynamic Programming". */
      pattern: z.enum(PATTERNS.map((entry) => entry.name) as [string, ...string[]]).optional(),
      /** Names of the typed inputs, camelCase: `n`, `nums`, `target`. */
      fields: z
        .array(z.string().regex(/^[a-z][A-Za-z0-9]*$/, "use a camelCase name like nums"))
        .min(1)
        .max(4),
      /** Worked examples the model is confident of. A person confirms them against the problem page. */
      examples: Examples.max(3),
    })
    .strict(),
  z
    .object({
      status: z.literal("needs-view"),
      /** Why none of the listed views can draw this problem's state. */
      reason: z.string().min(10).max(400),
      /** The view that would be needed, in a few words. */
      missing: z.string().min(3).max(120),
    })
    .strict(),
]);

export type ProposalResult = z.infer<typeof Proposal>;

/** Zod checks the shape; this checks what shape cannot: ids are distinct. */
export function checkProposal(result: ProposalResult): string[] {
  if (result.status !== "proposal") return [];
  const problems: string[] = [];
  const ids = result.approaches.map((approach) => approach.id);
  if (ids.length !== new Set(ids).size) problems.push("approach ids must be distinct");
  for (const approach of result.approaches) {
    const declared = approach.state.map((entry) => entry.name);
    if (declared.length !== new Set(declared).size) {
      problems.push(approach.id + ": state names must be distinct");
    }
    const kinds = [approach.canvas, ...approach.rail];
    if (inScope(kinds)) {
      if (!approach.vars || !approach.views) {
        problems.push(
          approach.id +
            ": declare `vars` (each trace variable with its type) and `views` (each view with its slots wired to those variables); every view here is one of " +
            SLOT_KINDS.join(", "),
        );
      } else {
        const declared = approach.views.map((entry) => entry.kind);
        if (declared.join(",") !== kinds.join(",")) {
          problems.push(
            approach.id +
              ": views must be the canvas first then the rail, in order: " +
              kinds.join(", "),
          );
        }
        problems.push(...checkViews(approach.id, approach.vars, approach.views, approach.state));
        // The other direction: a collection the views draw is a structure the code keeps,
        // so state must name it (a stack in the views and none in state is the 739 defect).
        for (const view of approach.views) {
          if (
            view.kind !== "scalar" &&
            !approach.state.some((entry) => entry.name === view.source)
          ) {
            problems.push(
              approach.id +
                ": view `" +
                view.id +
                "` draws " +
                view.source +
                ", but state declares no " +
                view.kind +
                " named " +
                view.source,
            );
          }
        }
      }
    }
    for (const entry of approach.state) {
      const fits = VIEWS_FOR_STRUCTURE[entry.kind] ?? [];
      if (!fits.includes(entry.view)) {
        problems.push(
          approach.id +
            ": " +
            entry.name +
            " is a " +
            entry.kind +
            ", so its view must be " +
            fits.join(" or ") +
            ", not " +
            entry.view,
        );
      }
    }
    // A declared set of vars and views is the truth about what the walk keeps; the
    // words-based guess below only stands in for it when nothing is declared.
    const promised = approach.views
      ? []
      : requiredStructures(approach.id + " " + approach.label + " " + approach.summary);
    for (const need of promised) {
      if (!approach.state.some((entry) => entry.kind === need.kind)) {
        problems.push(
          approach.id +
            ": the approach is described as keeping " +
            need.why +
            ", but state declares no " +
            need.kind +
            "; name it and the view that draws it",
        );
      }
    }
  }
  const names = [...result.fields].sort().join(",");
  result.examples.forEach((example, index) => {
    if (Object.keys(example.input).sort().join(",") !== names) {
      problems.push("example " + String(index + 1) + " must have exactly the fields " + names);
    }
  });
  return problems;
}
