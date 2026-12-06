/**
 * demo.ts - what a problem file has to provide.
 *
 * A demo is one problem: its label, the fields a viewer can edit, and one or more
 * approaches. An approach is a whole way of solving that problem - its own
 * measured source, its own notes - so switching approach
 * switches the run, not just a label. The renderer never sees any of this; it
 * gets one finished plan.
 */
import type { Plan } from "./plan";
import type { Provenance } from "./provenance";
import type { WatchEntry } from "./trace";

export interface DemoField {
  /** Key in the values record, and the input's name. */
  name: string;
  label: string;
  /** Short type label next to the field name, e.g. "string", "int[]". */
  hint?: string;
  value: string;
  placeholder?: string;
  /** Field takes the remaining width instead of a fixed narrow one. */
  wide?: boolean;
}

/**
 * What a run needs from a set of typed values, without building the plan: the
 * arguments to the entry function, the drawing context, and how to render the
 * answer. The gates run this in a sandbox; `build` uses the same values.
 */
export interface RunSetup {
  args: unknown[];
  context?: Record<string, unknown>;
  format?: (value: unknown) => string;
}

/** The source one approach runs, and what to capture while it runs. */
export interface RunSpec {
  source: string;
  entry: string;
  watch: WatchEntry[];
  notes: Record<string, string>;
}

/**
 * The structures an approach can keep while it runs. Each one has a view kind
 * that draws it; `scripts/generate/menu.ts` holds that pairing, and a test holds
 * the two lists equal, so a structure added here without a view fails the suite.
 */
export const STRUCTURE_KINDS = [
  "row",
  "stack",
  "queue",
  "map",
  "set",
  "heap",
  "linked",
  "tree",
  "grid",
  "graph",
  "groups",
  "trie",
  "scalar",
] as const;

export type StructureKind = (typeof STRUCTURE_KINDS)[number];

/**
 * One structure the approach depends on, and the view that draws it.
 *
 * Declared by the approach itself so a gate can check the pair: the value is
 * recorded in WATCH, the named view is drawn, and that view kind can show that
 * structure. A structure the walk keeps and nothing draws is a picture with a
 * hole in it, which is what this declaration exists to prevent.
 */
export interface StateEntry {
  /** The WATCH name the value is recorded under. */
  name: string;
  kind: StructureKind;
  /** Id of the view in VIEWS that draws it. */
  view: string;
}

/** One way of solving a problem, from the source that runs to the words under it. */
export interface ApproachSpec {
  /** Stable id, used in test ids and in the golden file names. */
  id: string;
  /** Chip text: what a reader would call this approach. */
  label: string;
  /** One sentence, under the chips: what it does and what it costs. */
  summary: string;
  /** Build a plan from the typed values. Throw an Error with a readable message
   *  when the input cannot be drawn; the caller keeps the last plan. */
  build: (values: Record<string, string>) => Plan;
  /** The same run, without building anything: what the gates execute. */
  setup: (values: Record<string, string>) => RunSetup;
  /** The source, entry, watch list and notes, so a gate can run it elsewhere. */
  run: RunSpec;
  /**
   * Each beat's reason, keyed by marker, when the approach was written as a spec.
   * A gate keeps the reason apart from the line the code derives, so it can check
   * the words the model wrote without reading the ones it did not.
   */
  whys?: Record<string, { why?: string; detail?: string }>;
  /**
   * The structures this approach keeps, each with the view that draws it.
   * Generated folders must declare it; the gate checks every entry against the
   * plan, and checks that no watched row is left undrawn.
   */
  state?: StateEntry[];
  /**
   * The most beats this approach's own input may produce. The contract keeps a
   * trace to 16 beats by default, so it stays watchable; a walk whose steps are
   * the point (a backtracking take-back, a rightward scan) says its own number.
   */
  beats?: number;
}

/**
 * One worked example: the field values to type, and the answer they must produce.
 * The examples belong to the problem, so the gate that runs them cannot agree
 * with a wrong solution the way a reference written by the same hand can.
 */
export interface DemoExample {
  input: Record<string, string>;
  result: string;
}

export interface DemoSpec {
  id: string;
  /** Chip text. */
  label: string;
  fields: DemoField[];
  /** At least one. A problem with a single approach shows no chip row at all. */
  approaches: ApproachSpec[];
  /** Id of the approach the problem opens on. */
  defaultApproach: string;
  /** Where its words came from: a statement link, our own examples. Required,
   *  so a new problem cannot arrive without one. */
  provenance: Provenance;
  /** Worked examples the solution must reproduce, at least one. Checked by the
   *  `examples` gate, independently of the reference. */
  examples: DemoExample[];
  /** A valid random input, from the same bounds the parser enforces. The
   *  differential gate feeds these through every approach. */
  randomValues?: (random: () => number) => Record<string, string>;
  /** An independent answer to compare a run against: null when the result is
   *  acceptable, or a sentence saying what is wrong with it. */
  /** True when a run's result means "no answer" for a problem whose statement
   *  guarantees one. The page then adds a neutral line under the output; the run
   *  itself is never blocked. Leave it out where "not found" is a real answer. */
  noAnswer?: (result: string) => boolean;
  checkReference?: (values: Record<string, string>, result: string) => string | null;
  /**
   * The constraint lines nothing parsed. When one of these is present and the
   * differential check disagrees, the check is skipped rather than failed: it cannot
   * claim to have tested a domain it does not know.
   */
  unaccountedConstraints?: string[];
  /** True when the picker could not reach the preferred beat count: the walk is short, not padded. */
  inputShort?: boolean;
}

export function initialValues(spec: DemoSpec): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of spec.fields) values[field.name] = field.value;
  return values;
}

/** The named approach, or the default one when the id is unknown. */
export function approachOf(spec: DemoSpec, id: string): ApproachSpec {
  return (
    spec.approaches.find((approach) => approach.id === id) ??
    spec.approaches.find((approach) => approach.id === spec.defaultApproach) ??
    spec.approaches[0]
  );
}

/** The chip row is drawn only when there is a real choice to make. */
export function showsApproachRow(spec: DemoSpec): boolean {
  return spec.approaches.length > 1;
}
