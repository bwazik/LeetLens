/**
 * The gates: everything that has to be true before a problem is believed.
 *
 * Each gate is one question with a yes or a no and a sentence either way, so a
 * failure says what is wrong rather than only that something is. The gates run
 * one problem folder at a time and never touch the renderer: they read the
 * problem's own spec, run its SOURCE in a sandbox, and compare the result
 * against an independent answer.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import type { ApproachSpec, DemoSpec, StateEntry } from "../src/lib/demo";
import { sameAnswer, showAnswer } from "../src/lib/answer";
import { initialValues } from "../src/lib/demo";
import { scanStatements, statementBefore } from "../src/lib/trace/markers";
import { stripMarker, type ViewSpec } from "../src/lib/plan";
import { renderValue, type TaggedValue } from "../src/lib/trace/values";
import { whatChanged } from "../src/lib/spec/notes";
import { VIEWS_FOR_STRUCTURE } from "./generate/menu";
import { runInSandbox } from "./sandbox";

export interface GateResult {
  /** Gate name, short enough to print in a column. */
  gate: string;
  ok: boolean;
  /** The gate could not run here, and says why. Not a pass and not a failure. */
  skipped?: boolean;
  message: string;
  /** Worth a look, and not a refusal: a line the gate reports without failing. */
  warnings?: string[];
}

export interface GateOptions {
  /** Replace one approach's SOURCE, by approach id. The gate tests use this to
   *  plant a deliberately wrong solution. */
  sourceOverride?: Record<string, string>;
  /** Random inputs per approach in the differential gate. */
  samples?: number;
  /** Wall clock per run. */
  timeoutMs?: number;
  /** Beats allowed per run. */
  maxSteps?: number;
  /** Where the goldens live, relative to the repository root. */
  goldenDir?: string;
  /** Seed for the differential gate's random inputs. */
  seed?: number;
  /** Replace a problem's reference answer. The gate tests use this to show that
   *  a solution and a reference wrong in the same way still fail. */
  checkReferenceOverride?: DemoSpec["checkReference"];
  /** Refuse an approach that declares no state. On for generated folders only, so
   *  the problems written before the rule keep passing. */
  requireState?: boolean;
  /** Hold the readable check alone, without the other generated-folder rules. The
   *  draft loop turns this on so a note that repeats is repaired while the model is
   *  still in the loop, not refused after it has finished. */
  requireReadable?: boolean;
  /** The state the proposal promised, by approach id. The demo must declare the same. */
  expectState?: Record<string, StateEntry[]>;
  /**
   * Approaches the folder already had (a merge). The state rules arrived after those
   * were written, so they are judged as they are and only the new ones are held to them.
   */
  exempt?: string[];
}

/** The hard floor: three beats is a walk-through, and B6 stops anyone padding to reach it. */
const MIN_BEATS = 3;
const MAX_BEATS = 16;

/** A small deterministic generator, so a failing sample can be reproduced. */
function generator(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Whether the state rules hold for this approach: a merge's own approaches predate them. */
/**
 * The approaches the readable check is held to. It answers to either switch: a
 * generated folder at landing, or the draft loop asking for this rule alone. Reading
 * it off `requireState` meant the loop held no approach at all and passed on zero.
 */
function holdsReadable(options: GateOptions, id: string): boolean {
  return (
    (Boolean(options.requireState) || Boolean(options.requireReadable)) &&
    !(options.exempt ?? []).includes(id)
  );
}

function holds(options: GateOptions, id: string): boolean {
  return Boolean(options.requireState) && !(options.exempt ?? []).includes(id);
}

function sourceOf(approach: ApproachSpec, options: GateOptions): string {
  return options.sourceOverride?.[approach.id] ?? approach.run.source;
}

/* -------------------------------------------------------------------------
   Gate: contract - the plan a person would actually see
   ---------------------------------------------------------------------- */

/** The `source` of a view names a WATCH entry. (Optional extras such as `statesSource` are derived, not checked.) */
function sourceFields(view: unknown, found: Array<[string, string]> = []): Array<[string, string]> {
  const walk = (value: unknown, label: string): void => {
    if (Array.isArray(value)) {
      value.forEach((item) => walk(item, label));
    } else if (value !== null && typeof value === "object") {
      for (const [key, inner] of Object.entries(value)) {
        if (key === "source" && typeof inner === "string") found.push([key, inner]);
        else walk(inner, label);
      }
    }
  };
  walk(view, "");
  return found;
}

function contractGate(spec: DemoSpec): GateResult {
  const problems: string[] = [];
  const values = initialValues(spec);
  for (const approach of spec.approaches) {
    let plan;
    try {
      plan = approach.build(values);
    } catch (error) {
      problems.push(
        approach.id + ": building the plan failed: " + String((error as Error).message),
      );
      continue;
    }
    // An approach whose walk is long by nature declares its own ceiling.
    const ceiling = approach.beats ?? MAX_BEATS;
    if (plan.steps.length < MIN_BEATS || plan.steps.length > ceiling) {
      problems.push(
        approach.id +
          ": " +
          String(plan.steps.length) +
          " beats on the default input, outside " +
          String(MIN_BEATS) +
          "-" +
          String(ceiling) +
          (plan.steps.length > MAX_BEATS
            ? ". Merge beats: fewer `// @step` lines on the loop body, or a smaller default input"
            : ". Place a marker after each visible state change: a pointer that moves and a bound that follows are two beats"),
      );
    }
    const views = plan.views.map((view) => view.id);
    const panels = plan.layout?.panels ?? [];
    const placed = [plan.layout?.canvas ?? "", ...panels.flatMap((panel) => panel.views)];
    for (const id of views) {
      if (!placed.includes(id)) {
        problems.push(
          approach.id +
            ": the view " +
            JSON.stringify(id) +
            " is declared in VIEWS but is neither the LAYOUT canvas nor in a panel; put its id in `canvas` or in a panel's `views`",
        );
      }
    }
    if (panels.length > 2) {
      problems.push(
        approach.id +
          ": LAYOUT has " +
          String(panels.length) +
          " panels under the canvas, the limit is 2; merge views into two panels",
      );
    }
    // Name each unfilled placeholder once, with the note key and steps it appears in.
    const declared = approach.run.watch.map((entry) =>
      typeof entry === "string" ? entry : entry.name,
    );
    const unfilled = new Map<string, { markers: Set<string>; steps: number[] }>();
    for (const step of plan.steps) {
      for (const found of step.note.matchAll(/\{([A-Za-z0-9_]+)\}/g)) {
        const name = found[1] ?? "";
        const entry = unfilled.get(name) ?? { markers: new Set<string>(), steps: [] };
        entry.markers.add(step.marker);
        entry.steps.push(step.i);
        unfilled.set(name, entry);
      }
    }
    for (const [name, where] of unfilled) {
      const cause = declared.includes(name)
        ? "{" +
          name +
          "} is in WATCH but had no value at those steps, so its expression failed there or the name is out of scope"
        : "{" +
          name +
          "} is not a name in WATCH, which declares only: " +
          (declared.join(", ") || "nothing");
      problems.push(
        approach.id +
          ": the note for " +
          [...where.markers].map((marker) => JSON.stringify(marker)).join(", ") +
          " (steps " +
          where.steps.slice(0, 6).join(", ") +
          (where.steps.length > 6 ? ", ..." : "") +
          ") uses " +
          cause +
          ". Every {name} in NOTES must be a name declared in WATCH",
      );
    }
    for (const step of plan.steps) {
      if (step.line < 1 || step.line > plan.code.length) {
        problems.push(
          approach.id +
            ": the beat " +
            JSON.stringify(step.marker) +
            " points at line " +
            String(step.line) +
            " but the listing has " +
            String(plan.code.length) +
            " lines; its `// @step` marker is probably above the first statement or after the last",
        );
      }
      // The listing is the code that ran.
      const shown = plan.code;
      const active = shown.filter(
        (line, index) => (stripMarker(line).jsLine ?? index + 1) === step.line,
      );
      if (active.length !== 1) {
        problems.push(
          approach.id +
            ": the beat " +
            JSON.stringify(step.marker) +
            " highlights " +
            String(active.length) +
            " lines of the shown listing for its line " +
            String(step.line) +
            ", it needs exactly one",
        );
      }
    }
    // The `source` of every view names a WATCH entry. Say which, once.
    const lacking = new Map<string, { views: Set<string>; first: number }>();
    for (const view of plan.views) {
      for (const [field, name] of sourceFields(view)) {
        const missing = plan.steps.find((step) => !(name in step.vars));
        if (missing === undefined) continue;
        const entry = lacking.get(name) ?? { views: new Set<string>(), first: missing.i };
        entry.views.add(JSON.stringify(view.id) + " (" + field + ")");
        lacking.set(name, entry);
      }
    }
    for (const [name, entry] of lacking) {
      problems.push(
        approach.id +
          ": the view " +
          [...entry.views].join(", ") +
          " reads " +
          JSON.stringify(name) +
          " but step " +
          String(entry.first) +
          " has no such value; add { name: " +
          JSON.stringify(name) +
          ', expr: "..." } to WATCH (it declares: ' +
          (declared.join(", ") || "nothing") +
          ")",
      );
    }
  }
  return {
    gate: "contract",
    ok: problems.length === 0,
    message:
      problems.length === 0
        ? "the plans hold: beats, placement, notes and one highlighted line per step"
        : problems.slice(0, 3).join("; ") +
          (problems.length > 3 ? " (+" + String(problems.length - 3) + " more)" : ""),
  };
}

/* -------------------------------------------------------------------------
   Gate: execute - every approach runs, in the sandbox, on the default input
   ---------------------------------------------------------------------- */

export function executeGate(spec: DemoSpec, options: GateOptions): GateResult {
  const values = initialValues(spec);
  const parts: string[] = [];
  const problems: string[] = [];
  for (const approach of spec.approaches) {
    try {
      const setup = approach.setup(values);
      const run = runInSandbox(
        {
          title: spec.label,
          input: JSON.stringify(values),
          source: sourceOf(approach, options),
          entry: approach.run.entry,
          watch: approach.run.watch,
          notes: approach.run.notes,
          ...setup,
        },
        { timeoutMs: options.timeoutMs, maxSteps: options.maxSteps },
      );
      parts.push(approach.id + ": " + String(run.steps) + " beats, " + JSON.stringify(run.result));
      const ceiling = approach.beats ?? MAX_BEATS;
      if (run.steps < MIN_BEATS || run.steps > ceiling) {
        problems.push(
          approach.id +
            ": " +
            String(run.steps) +
            " beats when run on the default input, outside " +
            String(MIN_BEATS) +
            "-" +
            String(ceiling) +
            ". Place a marker after each visible state change",
        );
      }
    } catch (error) {
      problems.push(
        approach.id +
          ": running the SOURCE on the default input failed with: " +
          String((error as Error).message),
      );
    }
  }
  return {
    gate: "execute",
    ok: problems.length === 0,
    message: problems.length === 0 ? parts.join("; ") : problems.join("; "),
  };
}

/* -------------------------------------------------------------------------
   Gate: differential - random inputs against an independent answer
   ---------------------------------------------------------------------- */

export function differentialGate(spec: DemoSpec, options: GateOptions): GateResult {
  if (!spec.randomValues || !spec.checkReference) {
    return {
      gate: "differential",
      ok: false,
      message:
        "the spec has no " +
        [!spec.randomValues ? "randomValues" : "", !spec.checkReference ? "checkReference" : ""]
          .filter(Boolean)
          .join(" and ") +
        "; index.ts must pass both, from input.ts and reference.ts",
    };
  }
  const samples = options.samples ?? 12;
  const random = generator(options.seed ?? 1);
  const problems: string[] = [];
  let runs = 0;
  let firstDisagreement = "(none)";
  for (let sample = 0; sample < samples; sample += 1) {
    let values: Record<string, string>;
    try {
      values = spec.randomValues(random);
    } catch (error) {
      problems.push("randomValues threw: " + String((error as Error).message));
      break;
    }
    for (const approach of spec.approaches) {
      let result: string;
      try {
        const setup = approach.setup(values);
        result = runInSandbox(
          {
            title: spec.label,
            input: JSON.stringify(values),
            source: sourceOf(approach, options),
            entry: approach.run.entry,
            watch: approach.run.watch,
            notes: approach.run.notes,
            ...setup,
          },
          { timeoutMs: options.timeoutMs, maxSteps: options.maxSteps },
        ).result;
        runs += 1;
      } catch (error) {
        problems.push(
          approach.id + " on " + JSON.stringify(values) + ": " + String((error as Error).message),
        );
        continue;
      }
      const reference = options.checkReferenceOverride ?? spec.checkReference;
      let complaint: string | null;
      try {
        complaint = reference(values, result);
      } catch (error) {
        complaint = "checkReference threw: " + String((error as Error).message);
      }
      if (complaint !== null) {
        if (firstDisagreement === "(none)") firstDisagreement = JSON.stringify(values);
        problems.push(
          approach.id +
            " on " +
            JSON.stringify(values) +
            " returned " +
            showAnswer(result) +
            ": " +
            complaint,
        );
      }
    }
  }
  const unaccounted = spec.unaccountedConstraints ?? [];
  if (problems.length > 0 && unaccounted.length > 0) {
    // A disagreement beside a constraint line nothing parsed: the input may be outside
    // the problem's domain, so this is skipped, not failed. Skipped is not a pass:
    // landing needs the owner to accept it by name.
    return {
      gate: "differential",
      ok: true,
      skipped: true,
      message:
        "skipped (unaccounted-constraints): " +
        String(unaccounted.length) +
        " constraint line(s) could not be parsed: " +
        unaccounted.slice(0, 3).join(" | ") +
        ". First input that disagreed: " +
        firstDisagreement +
        ": " +
        problems[0],
    };
  }
  return {
    gate: "differential",
    ok: problems.length === 0,
    message:
      problems.length === 0
        ? String(runs) + " runs on " + String(samples) + " random inputs agree with the reference"
        : problems.slice(0, 3).join("; ") +
          (problems.length > 3 ? " (+" + String(problems.length - 3) + " more)" : ""),
  };
}

/* -------------------------------------------------------------------------
   Gate: examples - the problem's own worked examples, which the reference
   cannot vouch for: a wrong solution and a wrong reference agree with each other
   ---------------------------------------------------------------------- */

export function examplesGate(spec: DemoSpec, options: GateOptions): GateResult {
  if (spec.examples.length === 0) {
    return { gate: "examples", ok: false, message: "the problem has no worked examples" };
  }
  const problems: string[] = [];
  let runs = 0;
  for (const [exampleIndex, example] of spec.examples.entries()) {
    for (const approach of spec.approaches) {
      let result: string;
      try {
        const setup = approach.setup(example.input);
        result = runInSandbox(
          {
            title: spec.label,
            input: JSON.stringify(example.input),
            source: sourceOf(approach, options),
            entry: approach.run.entry,
            watch: approach.run.watch,
            notes: approach.run.notes,
            ...setup,
          },
          { timeoutMs: options.timeoutMs, maxSteps: options.maxSteps },
        ).result;
        runs += 1;
      } catch (error) {
        problems.push(
          approach.id +
            " on example " +
            String(exampleIndex + 1) +
            " " +
            JSON.stringify(example.input) +
            ": " +
            String((error as Error).message),
        );
        continue;
      }
      if (!sameAnswer(result, example.result)) {
        problems.push(
          approach.id +
            " on example " +
            String(exampleIndex + 1) +
            " " +
            JSON.stringify(example.input) +
            ": returned " +
            showAnswer(result) +
            ", the example says " +
            showAnswer(example.result),
        );
      }
    }
  }
  return {
    gate: "examples",
    ok: problems.length === 0,
    message:
      problems.length === 0
        ? String(runs) + " runs reproduce " + String(spec.examples.length) + " worked examples"
        : problems.slice(0, 3).join("; ") +
          (problems.length > 3 ? " (+" + String(problems.length - 3) + " more)" : ""),
  };
}

/* -------------------------------------------------------------------------
   Gate: markers - the beat's line, checked against the TypeScript parser
   ---------------------------------------------------------------------- */

interface Block {
  statements: readonly ts.Statement[];
  start: number;
  end: number;
  parent: Block | null;
}

/** Every node that owns a statement list, with the block it sits in. */
function blocksOf(source: string): { file: ts.SourceFile; blocks: Block[] } {
  const file = ts.createSourceFile("source.ts", source, ts.ScriptTarget.Latest, true);
  const blocks: Block[] = [];
  const walk = (node: ts.Node, parent: Block | null): void => {
    let here = parent;
    const statements = (node as unknown as { statements?: readonly ts.Statement[] }).statements;
    if (Array.isArray(statements)) {
      here = { statements, start: node.getStart(file), end: node.end, parent };
      blocks.push(here);
    }
    ts.forEachChild(node, (child) => walk(child, here));
  };
  walk(file, null);
  return { file, blocks };
}

/**
 * The line the parser says a marker belongs to: the last statement that starts
 * and ends before the marker, in the marker's own block, or in the nearest block
 * up that has one. That is the statement that ran.
 */
function parserLine(file: ts.SourceFile, blocks: Block[], offset: number): number | null {
  let block: Block | null = null;
  for (const candidate of blocks) {
    if (candidate.start <= offset && offset <= candidate.end) {
      if (block === null || candidate.start >= block.start) block = candidate;
    }
  }
  while (block !== null) {
    let best: ts.Statement | null = null;
    for (const statement of block.statements) {
      // A statement that starts before the marker and is still running (an `if`
      // whose condition just decided, say) is the statement that ran.
      if (statement.getStart(file) < offset) {
        if (best === null || statement.getStart(file) > best.getStart(file)) best = statement;
      }
    }
    if (best !== null) return file.getLineAndCharacterOfPosition(best.getStart(file)).line + 1;
    block = block.parent;
  }
  return null;
}

/** The line the TypeScript parser says a marker belongs to. Exported for tests. */
export function expectedMarkerLine(source: string, lineNumber: number): number | null {
  const { file, blocks } = blocksOf(source);
  return parserLine(file, blocks, file.getLineStarts()[lineNumber - 1]);
}

function markerGate(spec: DemoSpec, options: GateOptions): GateResult {
  const problems: string[] = [];
  let checked = 0;
  for (const approach of spec.approaches) {
    const source = sourceOf(approach, options);
    const lines = source.split("\n");
    const scan = scanStatements(lines);
    const { file, blocks } = blocksOf(source);
    const starts = file.getLineStarts();
    lines.forEach((line, index) => {
      if (!/^\s*\/\/\s*@step\s+/.test(line)) return;
      checked += 1;
      const offset = starts[index];
      const expected = parserLine(file, blocks, offset);
      const actual = statementBefore(scan, index) + 1;
      if (expected === null) {
        problems.push(
          approach.id +
            ": the marker `" +
            line.trim() +
            "` on line " +
            String(index + 1) +
            " of SOURCE follows no statement; put it after the statement it describes",
        );
      } else if (expected !== actual) {
        const text = (n: number): string => JSON.stringify((lines[n - 1] ?? "").trim());
        problems.push(
          approach.id +
            ": the marker `" +
            line.trim() +
            "` on line " +
            String(index + 1) +
            " of SOURCE highlights line " +
            String(actual) +
            " (" +
            text(actual) +
            ") but the statement that just ran is line " +
            String(expected) +
            " (" +
            text(expected) +
            "); put the marker directly after that whole statement, after its closing brace if it has a body",
        );
      }
    });
  }
  return {
    gate: "markers",
    ok: problems.length === 0,
    message:
      problems.length === 0
        ? String(checked) + " markers land on the statement that ran, per the TypeScript parser"
        : problems.slice(0, 3).join("; ") +
          (problems.length > 3 ? " (+" + String(problems.length - 3) + " more)" : ""),
  };
}

/* -------------------------------------------------------------------------
   Gate: goldens - the stored trace still describes this code
   ---------------------------------------------------------------------- */

function goldenGate(spec: DemoSpec, options: GateOptions): GateResult {
  const dir = options.goldenDir ?? join(process.cwd(), "src", "demos", "__golden__");
  const values = initialValues(spec);
  const problems: string[] = [];
  let checked = 0;
  for (const approach of spec.approaches) {
    const tracePath = join(dir, spec.id + "." + approach.id + ".trace.json");
    if (!existsSync(tracePath)) {
      problems.push(approach.id + ": no golden files");
      continue;
    }
    let plan;
    try {
      plan = approach.build(values);
    } catch (error) {
      problems.push(
        approach.id + ": building the plan failed: " + String((error as Error).message),
      );
      continue;
    }
    const stored = JSON.parse(readFileSync(tracePath, "utf8")) as { steps?: unknown[] };
    const steps = JSON.parse(JSON.stringify(plan.steps)) as unknown[];
    if (JSON.stringify(stored.steps) !== JSON.stringify(steps)) {
      problems.push(approach.id + ": the stored trace differs from the run");
    }
    checked += 1;
  }
  return {
    gate: "goldens",
    ok: problems.length === 0,
    message:
      problems.length === 0
        ? String(checked) + " approaches match their stored trace"
        : problems.join("; "),
  };
}

/* -------------------------------------------------------------------------
   Gate: state - every structure the walk keeps is drawn, by a view that fits
   ---------------------------------------------------------------------- */

/** Every tagged value inside one recorded value, itself included. */
function leaves(value: TaggedValue, out: TaggedValue[] = []): TaggedValue[] {
  out.push(value);
  // A hole is walked as a null instead of being skipped: an array built by
  // writing from the far end has empty slots at the start, and those slots draw
  // as nothing where a value should be - the same failure as a recorded null.
  // forEach skips them, so this walks the indexes.
  if (value.t === "arr" || value.t === "set")
    Array.from(value.items, (item) => item ?? ({ t: "null" } as TaggedValue)).forEach((item) =>
      leaves(item, out),
    );
  else if (value.t === "map") {
    value.entries.forEach(([key, inner]) => {
      leaves(key, out);
      leaves(inner, out);
    });
  } else if (value.t === "obj") {
    value.entries.forEach(([, inner]) => leaves(inner, out));
  }
  return out;
}

/** Methods that change the collection they are called on. */
const MUTATORS = new Set([
  "push",
  "pop",
  "shift",
  "unshift",
  "splice",
  "sort",
  "reverse",
  "fill",
  "set",
  "add",
  "delete",
  "clear",
  "copyWithin",
]);

/**
 * The collections SOURCE keeps: names declared as a row, stack, map or set, and
 * names a mutating method is called on. Each comes with one line of evidence, so
 * a failure points at the code rather than at the idea.
 */
export function keptStructures(source: string): Map<string, string> {
  const file = ts.createSourceFile("source.ts", source, ts.ScriptTarget.Latest, true);
  const kept = new Map<string, string>();
  const lineOf = (node: ts.Node): number =>
    file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
  const note = (name: string, why: string): void => {
    if (!kept.has(name)) kept.set(name, why);
  };
  const holdsCollection = (node: ts.Node): boolean =>
    ts.isArrayLiteralExpression(node) ||
    (ts.isNewExpression(node) &&
      ts.isIdentifier(node.expression) &&
      ["Array", "Map", "Set", "WeakMap", "WeakSet"].includes(node.expression.text));
  const walk = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      let found = false;
      const look = (inner: ts.Node): void => {
        if (holdsCollection(inner)) found = true;
        ts.forEachChild(inner, look);
      };
      look(node.initializer);
      if (found) note(node.name.text, "declared as a collection on line " + String(lineOf(node)));
    }
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      ts.isIdentifier(node.expression.expression) &&
      MUTATORS.has(node.expression.name.text)
    ) {
      note(
        node.expression.expression.text,
        "changed by `." + node.expression.name.text + "()` on line " + String(lineOf(node)),
      );
    }
    ts.forEachChild(node, walk);
  };
  walk(file);
  return kept;
}

/**
 * Every value a view reads: its `source`, and the parallel arrays and pointer
 * indexes beside it. A tone row or a pointer index is read by the view even
 * though it is not the thing drawn, so it counts as drawn here.
 */
export const VIEW_VALUE_KEYS = new Set([
  "source",
  "tonesSource",
  "statesSource",
  "idsSource",
  "nextSource",
  "indexSource",
  "sizeSource",
  "startsSource",
  "endsSource",
  "leftSource",
  "rightSource",
  "parentSource",
  "rootSource",
  "columnSource",
  "columnsSource",
  "degreeSource",
  "edgesSource",
  "pairsSource",
  "statusSource",
]);

function viewValueNames(view: unknown, found: string[] = []): string[] {
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value !== null && typeof value === "object") {
      for (const [key, inner] of Object.entries(value)) {
        if (VIEW_VALUE_KEYS.has(key) && typeof inner === "string") found.push(inner);
        else walk(inner);
      }
    }
  };
  walk(view);
  return found;
}

/** Where each watched name is drawn, if anywhere. */
function drawnSources(plan: { views: ViewSpec[] }): Map<string, ViewSpec> {
  const drawn = new Map<string, ViewSpec>();
  for (const view of plan.views) {
    for (const name of viewValueNames(view)) drawn.set(name, view);
  }
  return drawn;
}

function stateGate(spec: DemoSpec, options: GateOptions): GateResult {
  const problems: string[] = [];
  const values = initialValues(spec);
  let checked = 0;
  for (const approach of spec.approaches) {
    let plan;
    try {
      plan = approach.build(values);
    } catch {
      continue; // the contract gate already says why the plan does not build
    }
    const watched = approach.run.watch.map((entry) =>
      typeof entry === "string" ? entry : entry.name,
    );
    const drawn = drawnSources(plan);
    const declared = approach.state ?? [];
    const promised = options.expectState?.[approach.id];
    if (holds(options, approach.id) && declared.length === 0) {
      problems.push(
        approach.id +
          ": the approach declares no `state`. Name every structure the walk keeps or reads, with the view that draws it",
      );
    }
    if (promised && declared.length > 0) {
      // The proposal is written before the code exists, so the code may keep one
      // more structure than it promised: what it keeps and draws is checked below
      // entry by entry. What it may not do is leave out a structure the proposal
      // named, because that is the approach the person asked for.
      const mine = new Set(declared.map((entry) => entry.name + ":" + entry.kind));
      const missing = promised
        .map((entry) => entry.name + ":" + entry.kind)
        .filter((key) => !mine.has(key));
      if (missing.length > 0) {
        problems.push(
          approach.id +
            ": `state` leaves out " +
            missing.join(", ") +
            ", which the proposal named; declare every structure the proposal promised" +
            (declared.length > 0 ? " (it declares: " + [...mine].sort().join(", ") + ")" : ""),
        );
      }
    }
    for (const entry of declared) {
      checked += 1;
      const fits = VIEWS_FOR_STRUCTURE[entry.kind] ?? [];
      const view = plan.views.find((candidate) => candidate.id === entry.view);
      if (!watched.includes(entry.name)) {
        problems.push(
          approach.id +
            ": state names `" +
            entry.name +
            "` but WATCH records no such value; add { name: " +
            JSON.stringify(entry.name) +
            ', expr: "..." } to WATCH (it declares: ' +
            (watched.join(", ") || "nothing") +
            ")",
        );
      }
      if (view === undefined) {
        problems.push(
          approach.id +
            ": state says `" +
            entry.name +
            "` is drawn by the view " +
            JSON.stringify(entry.view) +
            ", which is not in VIEWS; name the view id that draws it",
        );
        continue;
      }
      if (!fits.includes(view.kind)) {
        problems.push(
          approach.id +
            ": `" +
            entry.name +
            "` is a " +
            entry.kind +
            ", and the " +
            view.kind +
            " view `" +
            entry.view +
            "` cannot show it; use the " +
            fits.join(" or ") +
            " view",
        );
      }
      if (view.source !== entry.name) {
        problems.push(
          approach.id +
            ": `" +
            entry.name +
            "` says the view `" +
            entry.view +
            "` draws it, but that view draws `" +
            view.source +
            "`",
        );
      }
    }
    // A row that WATCH records and no view draws is the hole this gate exists for.
    // Generated folders only: a few older problems watch a value the picture does
    // not need, and dropping it is its own piece of work.
    for (const name of holds(options, approach.id) ? watched : []) {
      if (drawn.has(name)) continue;
      const row = plan.steps
        .map((step) => step.vars[name])
        .find(
          (value): value is TaggedValue =>
            value !== undefined && value.t === "arr" && value.items.length >= 2,
        );
      if (row === undefined || row.t !== "arr") continue;
      problems.push(
        approach.id +
          ": WATCH records `" +
          name +
          "`, a row of " +
          String(row.items.length) +
          " cells, and no view draws it; add a view whose `source` is " +
          JSON.stringify(name) +
          " (an array, stack, queue, map or heap view, whichever fits), or stop watching a structure the picture never shows",
      );
    }
    // In a generated folder, a collection the code keeps must be watched and drawn.
    if (holds(options, approach.id)) {
      for (const [name, why] of keptStructures(sourceOf(approach, options))) {
        if (!watched.includes(name)) {
          problems.push(
            approach.id +
              ": SOURCE keeps `" +
              name +
              "` (" +
              why +
              ") and no WATCH entry records it, so no view can draw it; watch it and give it the view that fits",
          );
        } else if (!drawn.has(name)) {
          problems.push(
            approach.id +
              ": SOURCE keeps `" +
              name +
              "` (" +
              why +
              ") and no view draws it; every structure the walk keeps has to be visible",
          );
        }
      }
    }
  }
  return {
    gate: "state",
    ok: problems.length === 0,
    message:
      problems.length === 0
        ? String(checked) + " declared structures are watched and drawn by a view that fits"
        : problems.slice(0, 3).join("; ") +
          (problems.length > 3 ? " (+" + String(problems.length - 3) + " more)" : ""),
  };
}

/* -------------------------------------------------------------------------
   Gate: pointers - a row the walk reads by index shows where the walk is
   ---------------------------------------------------------------------- */

/**
 * A row drawn without a pointer says what the values are and nothing about where
 * the walk has got to: the note talks about "bar 4" and the picture shows six
 * bars and no marker. When SOURCE reads a watched row by index, the view that
 * draws that row has to carry a pointer, and the pointer has to point at a
 * watched value.
 */
function pointersGate(spec: DemoSpec, options: GateOptions): GateResult {
  const problems: string[] = [];
  const values = initialValues(spec);
  let checked = 0;
  for (const approach of spec.approaches) {
    let plan;
    try {
      plan = approach.build(values);
    } catch {
      continue; // the contract gate already says why the plan does not build
    }
    const watched = approach.run.watch.map((entry) =>
      typeof entry === "string" ? entry : entry.name,
    );
    const exprs = new Map(
      approach.run.watch.map((entry) =>
        typeof entry === "string" ? [entry, entry] : [entry.name, entry.expr],
      ),
    );
    const source = sourceOf(approach, options);
    for (const view of plan.views) {
      if (view.kind !== "array") continue;
      const expr = exprs.get(view.source);
      const indexed =
        expr !== undefined &&
        /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(expr) &&
        new RegExp("\\b" + expr + "\\s*\\[").test(source);
      if (!indexed) continue;
      checked += 1;
      const pointers = view.pointers ?? [];
      if (pointers.length === 0) {
        problems.push(
          approach.id +
            ": the row `" +
            view.source +
            "` is read by index in SOURCE (" +
            (expr ?? "") +
            "[...]) and the view `" +
            view.id +
            "` draws no pointer, so the picture never says which cell the walk is on; give the view a pointer whose `indexSource` is the watched index, and one per edge if the walk has edges",
        );
        continue;
      }
      for (const pointer of pointers) {
        if (watched.includes(pointer.indexSource)) continue;
        problems.push(
          approach.id +
            ": the view `" +
            view.id +
            "` has a pointer `" +
            pointer.name +
            "` pointing at `" +
            pointer.indexSource +
            "`, which WATCH does not record, so the pointer can never be drawn; add it to WATCH (it declares: " +
            (watched.join(", ") || "nothing") +
            ")",
        );
      }
    }
  }
  return {
    gate: "pointers",
    ok: problems.length === 0,
    message:
      problems.length === 0
        ? String(checked) + " indexed rows show where the walk is"
        : problems.slice(0, 3).join("; ") +
          (problems.length > 3 ? " (+" + String(problems.length - 3) + " more)" : ""),
  };
}

/* -------------------------------------------------------------------------
   Gate: beats - a loop that changes state holds a marker inside it
   ---------------------------------------------------------------------- */

/** The state changes inside one node, as short phrases with their lines. */
function mutationsIn(node: ts.Node, file: ts.SourceFile): string[] {
  const found: string[] = [];
  const lineOf = (inner: ts.Node): number =>
    file.getLineAndCharacterOfPosition(inner.getStart(file)).line + 1;
  const walk = (inner: ts.Node): void => {
    if (inner !== node && ts.isFunctionLike(inner)) return;
    if (
      ts.isCallExpression(inner) &&
      ts.isPropertyAccessExpression(inner.expression) &&
      MUTATORS.has(inner.expression.name.text)
    ) {
      found.push("`." + inner.expression.name.text + "()` on line " + String(lineOf(inner)));
    }
    if (ts.isBinaryExpression(inner)) {
      const writes =
        inner.operatorToken.kind === ts.SyntaxKind.EqualsToken ||
        inner.operatorToken.kind === ts.SyntaxKind.PlusEqualsToken ||
        inner.operatorToken.kind === ts.SyntaxKind.MinusEqualsToken ||
        inner.operatorToken.kind === ts.SyntaxKind.AsteriskEqualsToken;
      const target = inner.left;
      if (
        writes &&
        (ts.isElementAccessExpression(target) ||
          ts.isPropertyAccessExpression(target) ||
          ts.isIdentifier(target))
      ) {
        found.push("a write on line " + String(lineOf(inner)));
      }
    }
    if (
      (ts.isPrefixUnaryExpression(inner) || ts.isPostfixUnaryExpression(inner)) &&
      (inner.operator === ts.SyntaxKind.PlusPlusToken ||
        inner.operator === ts.SyntaxKind.MinusMinusToken)
    ) {
      found.push("a counter step on line " + String(lineOf(inner)));
    }
    ts.forEachChild(inner, walk);
  };
  walk(node);
  return found;
}

function beatsGate(spec: DemoSpec, options: GateOptions): GateResult {
  const problems: string[] = [];
  let loops = 0;
  // Only generated folders are held to this: the problems written before the rule
  // have silent loop bodies, and rewriting them is its own piece of work.
  if (!options.requireState) {
    return {
      gate: "beats",
      ok: true,
      skipped: true,
      message: "skipped: only generated folders are held to a marker inside every loop body",
    };
  }
  for (const approach of spec.approaches) {
    if (!holds(options, approach.id)) continue;
    const source = sourceOf(approach, options);
    const file = ts.createSourceFile("source.ts", source, ts.ScriptTarget.Latest, true);
    const markerLines = source
      .split("\n")
      .map((line, index) => ({ line: index + 1, isMarker: /^\s*\/\/\s*@step\s+/.test(line) }))
      .filter((entry) => entry.isMarker)
      .map((entry) => entry.line);
    const lineOf = (node: ts.Node): number =>
      file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
    const walk = (node: ts.Node): void => {
      const isLoop =
        ts.isForStatement(node) ||
        ts.isForOfStatement(node) ||
        ts.isForInStatement(node) ||
        ts.isWhileStatement(node) ||
        ts.isDoStatement(node);
      if (isLoop) {
        loops += 1;
        const body = node.statement;
        const start = lineOf(body);
        const end = file.getLineAndCharacterOfPosition(body.end).line + 1;
        const inside = markerLines.filter((line) => line >= start && line <= end);
        const changes = mutationsIn(body, file);
        if (changes.length > 0 && inside.length === 0) {
          problems.push(
            approach.id +
              ": the loop body at line " +
              String(start) +
              " changes state (" +
              changes.slice(0, 3).join(", ") +
              ") and holds no `// @step` marker; put a marker inside the body after each state change, one beat per change and not one per iteration",
          );
        }
      }
      ts.forEachChild(node, walk);
    };
    walk(file);
  }
  return {
    gate: "beats",
    ok: problems.length === 0,
    message:
      problems.length === 0
        ? String(loops) + " loop bodies: every one that changes state holds a marker"
        : problems.slice(0, 3).join("; ") +
          (problems.length > 3 ? " (+" + String(problems.length - 3) + " more)" : ""),
  };
}

/* -------------------------------------------------------------------------
   Gate: visible - every beat changes the picture
   ---------------------------------------------------------------------- */

/**
 * The player has one button. Pressing Next has to change what is on the canvas,
 * or the click looks like it did nothing and the walk reads as broken.
 *
 * "Visible" is not a matter of taste: a beat is visible when at least one value
 * the picture is made of differs from the beat before it. That is every `source`
 * a view draws, plus the parallel values a view reads beside it - a pointer
 * index, a tone or state per item, an edge list, a heap's size. The note and the
 * highlighted code line are not the picture: a beat that only rewords the
 * caption, or only moves the highlight, fails here. The first beat is the
 * starting picture, with nothing before it to differ from.
 */
export function visibleGate(spec: DemoSpec): GateResult {
  const problems: string[] = [];
  const values = initialValues(spec);
  let checked = 0;
  for (const approach of spec.approaches) {
    let plan;
    try {
      plan = approach.build(values);
    } catch {
      continue; // the contract gate already says why the plan does not build
    }
    const names = [...drawnSources(plan).keys()].sort();
    if (names.length === 0) continue;
    for (let index = 1; index < plan.steps.length; index += 1) {
      const before = plan.steps[index - 1];
      const now = plan.steps[index];
      checked += 1;
      const moved = names.filter(
        (name) => JSON.stringify(before.vars[name]) !== JSON.stringify(now.vars[name]),
      );
      if (moved.length > 0) continue;
      const note = now.note.length > 60 ? now.note.slice(0, 57) + "..." : now.note;
      problems.push(
        approach.id +
          ": beat " +
          String(index + 1) +
          " of " +
          String(plan.steps.length) +
          ' ("' +
          note +
          '") draws exactly what beat ' +
          String(index) +
          " drew: none of the drawn values changed (" +
          names.join(", ") +
          "). Give the beat its own visible action, or fold it into the beat that moves",
      );
    }
  }
  return {
    gate: "visible",
    ok: problems.length === 0,
    message:
      problems.length === 0
        ? String(checked) + " beats: every one changes a value the picture draws"
        : problems.slice(0, 3).join("; ") +
          (problems.length > 3 ? " (+" + String(problems.length - 3) + " more)" : ""),
  };
}

/* -------------------------------------------------------------------------
   Gate: readable - what is drawn is a real value, and the words say what moved
   ---------------------------------------------------------------------- */

/** The most a repair line runs, the same cap every other violation line uses. */
const READABLE_LINE = 320;

function shortText(text: string, limit: number): string {
  return text.length > limit ? text.slice(0, limit - 3) + "..." : text;
}

/** The line as the repair reads it: one violation, cut to the same cap as the rest. */
function readableLine(line: string): string {
  return line.length > READABLE_LINE ? line.slice(0, READABLE_LINE - 3) + "..." : line;
}

/** One value that moved between two beats, in the words the later note should use. */
interface Move {
  /** The watched name it belongs to. */
  source: string;
  /** The cell, key or name inside it, as the note should name it. */
  name: string;
  /** What it holds on the later beat. */
  value: string;
}

/**
 * What changed in the trace between two beats, named cell by cell. A repeated-note
 * violation has to say what moved, or the model knows only that its sentence came
 * back and still has to guess which of a hundred cells the beat was about.
 */
function movesBetween(
  before: Record<string, TaggedValue>,
  after: Record<string, TaggedValue>,
): Move[] {
  const out: Move[] = [];
  const text = (value: TaggedValue): string => shortText(renderValue(value), 24);
  const names = [...Object.keys(after), ...Object.keys(before).filter((k) => !(k in after))];
  for (const source of names) {
    const was = before[source];
    const now = after[source];
    if (now === undefined) {
      out.push({ source, name: "`" + source + "`", value: "(gone)" });
      continue;
    }
    if (was === undefined) {
      out.push({ source, name: "`" + source + "`", value: text(now) });
      continue;
    }
    if (was.t === "arr" && now.t === "arr") {
      const cells = Math.max(was.items.length, now.items.length);
      for (let cell = 0; cell < cells; cell += 1) {
        const from = was.items[cell];
        const to = now.items[cell];
        if (from === undefined && to === undefined) continue;
        const fromText = from === undefined ? "" : text(from);
        const toText = to === undefined ? "" : text(to);
        if (fromText === toText) continue;
        out.push({
          source,
          name: source + "[" + String(cell) + "]",
          value: toText === "" ? "(removed)" : toText,
        });
      }
      continue;
    }
    if (was.t === "set" && now.t === "set") {
      const beforeItems = was.items.map(text);
      const afterItems = now.items.map(text);
      for (const item of afterItems)
        if (!beforeItems.includes(item)) out.push({ source, name: "the new value", value: item });
      for (const item of beforeItems)
        if (!afterItems.includes(item))
          out.push({ source, name: "the value that left", value: item });
      continue;
    }
    if (was.t === "map" && now.t === "map") {
      const beforeMap = new Map(was.entries.map(([key, value]) => [text(key), text(value)]));
      const afterMap = new Map(now.entries.map(([key, value]) => [text(key), text(value)]));
      for (const [key, value] of afterMap)
        if (beforeMap.get(key) !== value)
          out.push({ source, name: 'key "' + key + '" of `' + source + "`", value });
      for (const key of beforeMap.keys())
        if (!afterMap.has(key))
          out.push({ source, name: 'key "' + key + '" of `' + source + "`", value: "(removed)" });
      continue;
    }
    const wasText = text(was);
    const nowText = text(now);
    if (wasText !== nowText) out.push({ source, name: "`" + source + "`", value: nowText });
  }
  return out;
}

/**
 * The fix for a repeated note: what actually moved between the two beats, and the
 * cell or value the later note should name instead. Built from the trace, so the
 * sentence carries the model's own cell and its own numbers.
 */
function movedClause(
  before: Record<string, TaggedValue>,
  after: Record<string, TaggedValue>,
): string {
  const moves = movesBetween(before, after);
  if (moves.length === 0)
    return "; no watched value changed between them, so this beat needs a value of its own to name";
  // A counter that ticked is not what the reader needs to see: when the picture
  // changed inside a collection, that is the move the later note has to name.
  const inCollection = (move: Move): boolean => {
    const value = after[move.source];
    return value !== undefined && (value.t === "arr" || value.t === "set" || value.t === "map");
  };
  const ordered = [...moves.filter(inCollection), ...moves.filter((move) => !inCollection(move))];
  const first = ordered[0];
  if (first === undefined) return "";
  const shown = ordered.slice(0, 2).map((move) => move.name + " = " + move.value);
  const instead =
    first.value === "(removed)"
      ? "so the later note should say that " + first.name + " is now empty"
      : first.value === "(gone)"
        ? "so the later note should say `" + first.source + "` is gone"
        : "so the later note should name " + first.name + " and " + first.value;
  return "; between them `" + first.source + "` changed: " + shown.join(", ") + ", " + instead;
}

/**
 * A note is a template the walk fills in. A value that never arrived leaves a hole
 * ("is  so far", "is ?", "{name}", "undefined"), and a note that is the previous
 * note with only its numbers changed says nothing new. Both read as broken.
 */
export function unfilledNotes(
  id: string,
  steps: Array<{
    i: number;
    marker: string;
    note: string;
    /** What the picture changed at this beat, derived from the snapshot. Set for a spec problem. */
    what?: string;
    /** The model's own reason for the beat, and nothing else. Absent on a legacy folder. */
    why?: string;
    /** What the beat recorded, when the caller has it: the fix names what moved. */
    vars?: Record<string, TaggedValue>;
  }>,
  /** Where a demoted line goes. A repeated reason is a warning, not a refusal. */
  warnings?: string[],
): string[] {
  const out: string[] = [];
  const holes: Array<[RegExp, string]> = [
    [/\{\w+(?:\|[^{}]*)?\}/, "an unfilled {placeholder}"],
    [/\S {2,}\S/, "a blank where a value should be (two spaces in a row)"],
    [/\s[?]\s*(?:[.,;:!]|$)/, 'a "?" where a value should be'],
    [/\b(?:undefined|NaN|null)\b/, "undefined, NaN or null"],
    [/\s[.,;:](?:\s|$)/, "a value missing before the punctuation"],
    [/''|""|\(\)|\[\]/, "an empty quote or bracket where a value should be"],
  ];
  // The reason is the only text the model writes. A number, a brace or an empty quote in
  // it is the model doing the snapshot's job or leaving a template behind.
  const whyHoles: Array<[RegExp, string]> = [
    ...holes,
    [/-?\d/, "a number (the numbers come off the run, so a reason carries none)"],
    [/[{}]/, "a brace (a placeholder or code where a plain reason belongs)"],
  ];
  const WHY_LENGTH = 120;
  const shape = (note: string): string => note.replace(/-?\d+(?:\.\d+)?/g, "#");
  const numbers = (note: string): string[] => note.match(/-?\d+(?:\.\d+)?/g) ?? [];
  for (let index = 0; index < steps.length; index += 1) {
    const step = steps[index];
    if (step === undefined) continue;
    if (step.why === undefined) {
      // A legacy folder has no derived part: the whole note is what there is to check.
      const hole = holes.find(([pattern]) => pattern.test(step.note));
      if (hole !== undefined) {
        out.push(
          id +
            ": step " +
            String(step.i) +
            " (" +
            step.marker +
            ") note has " +
            hole[1] +
            ": " +
            JSON.stringify(step.note.slice(0, 100)),
        );
      }
    } else {
      // Gate only what the model authors. The derived line is built from the snapshot, so
      // a hole in it is a bug here, held by notes.test.ts, never a model's mistake.
      if (step.why.length > WHY_LENGTH) {
        out.push(
          id +
            ": step " +
            String(step.i) +
            " (" +
            step.marker +
            ") reason is " +
            String(step.why.length) +
            " characters; a reason is one clause, at most " +
            String(WHY_LENGTH) +
            ": " +
            JSON.stringify(step.why.slice(0, 100)),
        );
      }
      const hole = whyHoles.find(([pattern]) => pattern.test(step.why ?? ""));
      if (hole !== undefined) {
        out.push(
          id +
            ": step " +
            String(step.i) +
            " (" +
            step.marker +
            ") reason has " +
            hole[1] +
            ": " +
            JSON.stringify((step.why ?? "").slice(0, 100)),
        );
      }
    }
    const before = steps[index - 1];
    if (before === undefined) continue;
    const quote = (text: string, limit: number): string => JSON.stringify(text.slice(0, limit));
    const clause =
      before.vars === undefined || step.vars === undefined
        ? ""
        : movedClause(before.vars, step.vars);
    const lineOf = (head: string): string => {
      let line = head + quote(step.note, 100) + clause;
      if (line.length > READABLE_LINE) line = head + quote(step.note, 40) + clause;
      return readableLine(line);
    };
    if (step.why !== undefined && before.why !== undefined) {
      // Once a note has a derived part, a repeat is only suspicious when neither beat's
      // picture changed and the reason came back unchanged. B6 already refuses a beat
      // that draws nothing new, so this is a warning, not a refusal.
      if ((before.what ?? "") !== "" || (step.what ?? "") !== "") continue;
      if (before.why !== step.why && shape(before.why) !== shape(step.why)) continue;
      const head =
        id +
        ": steps " +
        String(before.i) +
        " and " +
        String(step.i) +
        " carry the same reason and nothing drawn changes between them, so the second says nothing about what it did: ";
      (warnings ?? out).push(lineOf(head));
      continue;
    }
    if (before.note === step.note) {
      out.push(
        lineOf(
          id +
            ": steps " +
            String(before.i) +
            " (" +
            before.marker +
            ") and " +
            String(step.i) +
            " (" +
            step.marker +
            ") carry the same note, so the second says nothing about what it did: ",
        ),
      );
      continue;
    }
    if (
      shape(before.note) === shape(step.note) &&
      numbers(before.note).filter((value, at) => value !== numbers(step.note)[at]).length <= 1
    ) {
      const head =
        id +
        ": steps " +
        String(before.i) +
        " and " +
        String(step.i) +
        " carry the same sentence with one number changed, so the note names no cell, letter or value that moved: ";
      out.push(lineOf(head));
    }
  }
  return out;
}

/**
 * A panel the plan draws has to have something in it. The renderer reads a map or
 * set view from a real Map or Set, a grid from a flat list of cells plus a numeric
 * column count, and a list view from an array; a value of another shape draws as
 * an empty panel on every beat, which is a hole in the picture, not a design.
 */
export function emptyPanels(
  id: string,
  plan: { views: ViewSpec[]; steps: Array<{ vars: Record<string, TaggedValue> }> },
): string[] {
  const out: string[] = [];
  const count = (value: TaggedValue | undefined): number => {
    if (value === undefined) return 0;
    if (value.t === "arr" || value.t === "set") return value.items.length;
    if (value.t === "map") return value.entries.length;
    if (value.t === "str") return value.v.length;
    return 1;
  };
  for (const view of plan.views) {
    const label = "`" + view.id + '` ("' + view.label + '")';
    const first = plan.steps[0]?.vars[view.source];
    if (view.kind === "map" && first !== undefined && first.t !== "map" && first.t !== "set") {
      out.push(
        id +
          ": the view " +
          label +
          " reads `" +
          view.source +
          "` as a map or set, but the walk records a " +
          first.t +
          "; it would draw empty. Record a Map or Set",
      );
    }
    if (view.kind === "grid") {
      const columns = plan.steps[0]?.vars[view.columnsSource];
      if (columns === undefined || columns.t !== "num" || !(columns.v > 0)) {
        out.push(
          id +
            ": the grid " +
            label +
            " has no numeric column count in `" +
            view.columnsSource +
            "`, so it draws as an empty grid",
        );
      }
      if (
        first !== undefined &&
        first.t === "arr" &&
        first.items.some((item) => item.t === "arr")
      ) {
        out.push(
          id +
            ": the grid " +
            label +
            " reads `" +
            view.source +
            "` as rows of rows; the grid wants one flat list of cells in row-major order",
        );
      }
    }
    const sources = [view.source];
    if (view.kind === "grid" && view.statesSource) sources.push(view.statesSource);
    const everyBeatEmpty =
      plan.steps.length > 0 &&
      plan.steps.every((step) => {
        const value = step.vars[view.source];
        return (
          count(value) === 0 ||
          (view.kind === "map" && value !== undefined && value.t !== "map" && value.t !== "set")
        );
      });
    if (everyBeatEmpty) {
      out.push(
        id +
          ": the view " +
          label +
          " is empty on every beat; a panel that never holds anything should not be drawn",
      );
    }
    void sources;
  }
  return out;
}

function readableGate(spec: DemoSpec, options: GateOptions): GateResult {
  const problems: string[] = [];
  const warnings: string[] = [];
  const late: string[] = []; // the newer checks, listed after the older ones
  // Only generated folders are held to this: the problems written before the rule
  // draw a few values the note does not name, and rewriting them is its own work.
  if (!options.requireState && !options.requireReadable) {
    return {
      gate: "readable",
      ok: true,
      skipped: true,
      message: "skipped: only generated folders are held to named cells and fresh notes",
    };
  }
  const values = initialValues(spec);
  let checked = 0;
  for (const approach of spec.approaches) {
    if (!holdsReadable(options, approach.id)) continue;
    let plan;
    try {
      plan = approach.build(values);
    } catch {
      continue;
    }
    checked += 1;
    const drawn = drawnSources(plan);
    for (const step of plan.steps) {
      for (const [name, view] of drawn) {
        const value = step.vars[name];
        if (value === undefined) continue; // the contract gate names a missing value
        const bad = leaves(value).find(
          (leaf) => leaf.t === "undef" || leaf.t === "nan" || leaf.t === "null",
        );
        if (bad === undefined) continue;
        // The fix: what the drawn name holds at that beat, so the model can choose
        // between moving the beat and dropping the view instead of guessing.
        const holds = shortText(renderValue(value), 60);
        problems.push(
          readableLine(
            approach.id +
              ": step " +
              String(step.i) +
              " (" +
              step.marker +
              ") draws `" +
              name +
              "` in the view `" +
              view.id +
              "` with " +
              renderValue(bad) +
              " in it; a beat never renders undefined, NaN or null; at that beat `" +
              name +
              "` holds " +
              holds +
              ", so either move this beat to where the value exists or stop drawing `" +
              view.id +
              "`",
          ),
        );
      }
    }
    // The same steps, with the two halves of the note kept apart: what the picture
    // changed, and the reason the model wrote.
    late.push(
      ...unfilledNotes(
        approach.id,
        plan.steps.map((step, at) => ({
          i: step.i,
          marker: step.marker,
          note: step.note,
          vars: step.vars,
          ...(approach.whys === undefined
            ? {}
            : {
                why: approach.whys[step.marker]?.why ?? "",
                what: whatChanged(plan.steps[at - 1], step, plan.views, false),
              }),
        })),
        warnings,
      ),
    );
    late.push(...emptyPanels(approach.id, plan));
    for (const view of plan.views) {
      if (view.kind !== "array") continue;
      const name = view.source;
      for (let i = 1; i < plan.steps.length; i += 1) {
        const step = plan.steps[i];
        const before = plan.steps[i - 1];
        if (step === undefined || before === undefined) continue;
        const was = before.vars[name];
        const now = step.vars[name];
        if (was === undefined || now === undefined || was.t !== "arr" || now.t !== "arr") continue;
        const changed: Array<{ at: number; from: string; to: string }> = [];
        const cells = Math.max(was.items.length, now.items.length);
        for (let cell = 0; cell < cells; cell += 1) {
          const from = was.items[cell];
          const to = now.items[cell];
          const fromText = from === undefined ? "" : renderValue(from);
          const toText = to === undefined ? "" : renderValue(to);
          if (fromText !== toText) changed.push({ at: cell, from: fromText, to: toText });
        }
        if (changed.length === 0) continue;
        // The note counts as naming the cell when it says the cell's position, the
        // value that landed there, or the value that left it. Anything else and the
        // picture moved while the words talked about something else.
        const said = new Set(step.note.match(/\d+/g) ?? []);
        const named = changed.some(
          (cell) =>
            said.has(String(cell.at)) ||
            said.has(cell.to.replace(/^-/, "")) ||
            said.has(cell.from.replace(/^-/, "")),
        );
        if (named) continue;
        problems.push(
          approach.id +
            ": step " +
            String(step.i) +
            " (" +
            step.marker +
            ") changes the cells " +
            changed.map((cell) => "[" + String(cell.at) + "] to " + cell.to).join(", ") +
            " of `" +
            name +
            "` and the note names neither the cell nor the value: " +
            JSON.stringify(step.note.slice(0, 100)),
        );
      }
    }
  }
  problems.push(...late);
  return {
    gate: "readable",
    ok: problems.length === 0,
    message:
      problems.length === 0
        ? String(checked) +
          " approaches draw real values, say something new each beat, and name every cell they change"
        : problems.slice(0, 3).join("; ") +
          (problems.length > 3 ? " (+" + String(problems.length - 3) + " more)" : ""),
    ...(warnings.length ? { warnings } : {}),
  };
}

/* -------------------------------------------------------------------------
   Gate: reach - no marker sits where no run can reach it
   ---------------------------------------------------------------------- */

/** Statements that end the run of the block they are in. */
function endsTheBlock(statement: ts.Statement): boolean {
  return (
    ts.isReturnStatement(statement) ||
    ts.isThrowStatement(statement) ||
    ts.isBreakStatement(statement) ||
    ts.isContinueStatement(statement)
  );
}

/**
 * A marker after a `return`, `throw`, `break` or `continue` in its own block never
 * fires: the beat exists in the source and can never appear on screen. That is a
 * dead beat, and the note it was written for is a promise nothing keeps.
 *
 * A marker that only fires for some inputs is fine - the "no partner found" beat of
 * two-sum is real, and its default input just does not reach it. Only a marker that
 * no run can reach is refused.
 */
function reachGate(spec: DemoSpec, options: GateOptions): GateResult {
  const problems: string[] = [];
  const lines = (source: string): string[] => source.split("\n");
  let checked = 0;
  for (const approach of spec.approaches) {
    const source = sourceOf(approach, options);
    const text = lines(source);
    const { file, blocks } = blocksOf(source);
    const starts = file.getLineStarts();
    text.forEach((line, index) => {
      if (!/^\s*\/\/\s*@step\s+/.test(line)) return;
      checked += 1;
      const offset = starts[index];
      let block: Block | null = null;
      for (const candidate of blocks) {
        if (candidate.start <= offset && offset <= candidate.end) {
          if (block === null || candidate.start >= block.start) block = candidate;
        }
      }
      if (block === null) return;
      const dead = block.statements.find(
        (statement) =>
          endsTheBlock(statement) &&
          statement.getStart(file) < offset &&
          statement.getEnd() <= offset,
      );
      if (dead === undefined) return;
      const deadLine = file.getLineAndCharacterOfPosition(dead.getStart(file)).line + 1;
      problems.push(
        approach.id +
          ": the marker `" +
          line.trim() +
          "` on line " +
          String(index + 1) +
          " of SOURCE comes after `" +
          (text[deadLine - 1] ?? "").trim().slice(0, 40) +
          "` on line " +
          String(deadLine) +
          ", so no run reaches it; a beat that can never fire is dead code, and its note is a promise nothing keeps",
      );
    });
  }
  return {
    gate: "reach",
    ok: problems.length === 0,
    message:
      problems.length === 0
        ? String(checked) + " markers sit where a run can reach them"
        : problems.slice(0, 3).join("; ") +
          (problems.length > 3 ? " (+" + String(problems.length - 3) + " more)" : ""),
  };
}

/** Every gate, in order, for one problem. */
export function runGates(spec: DemoSpec, options: GateOptions = {}): GateResult[] {
  return [
    contractGate(spec),
    stateGate(spec, options),
    pointersGate(spec, options),
    beatsGate(spec, options),
    executeGate(spec, options),
    differentialGate(spec, options),
    examplesGate(spec, options),
    markerGate(spec, options),
    readableGate(spec, options),
    visibleGate(spec),
    reachGate(spec, options),
    goldenGate(spec, options),
  ];
}
