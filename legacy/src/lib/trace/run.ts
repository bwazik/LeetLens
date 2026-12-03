/**
 * run.ts - run one source string and record a step at every beat.
 *
 * The source is the only artifact: the text that runs and the text on screen
 * are the same string, and a beat's line number is read off that text, so no
 * demo passes a line number by hand.
 */
import { Recorder, type Trace } from "./values";
import { scanStatements, statementBefore } from "./markers";

/* ---------------------------------------------------------------------------
   The compiler: markers in, measured steps out
   ------------------------------------------------------------------------ */

/** A line that marks a beat: `// @step name`, optionally `if <expression>`. */
const STEP_MARKER = /^\s*\/\/\s*@step\s+([A-Za-z0-9_-]+)(?:\s+if\s+(.+?))?\s*$/;

type Hit = (name: string, line: number, thunks: Record<string, (beat: string) => unknown>) => void;

export type WatchEntry = string | { name: string; expr: string };

/**
 * Beats allowed when a caller does not say. The gates pass their own, smaller
 * one; the page keeps a high ceiling so a runaway source is a sentence instead
 * of a frozen tab.
 */
export const DEFAULT_MAX_STEPS = 5000;

/** How many sources this module has compiled. A test reads it to prove that
 *  importing the problems runs nothing. */
let compiled = 0;

export function compileCount(): number {
  return compiled;
}

export interface RunOptions {
  title: string;
  input: string;
  /**
   * The source that runs, and the source that is shown. Lines matching
   * `// @step <name>` are the beats: they are compiled into the capture calls
   * at the same line, and removed from the displayed text.
   */
  source: string;
  /** Function declared in `source` to call. */
  entry: string;
  /** Arguments for `entry`. */
  args: unknown[];
  /** Variables captured at every beat. A name that is not in scope yet is
   *  recorded as undefined rather than throwing. */
  watch: WatchEntry[];
  /** Sentence per beat; `{name}` is filled from the captured variables. */
  notes: Record<string, string>;
  /** How to render what `entry` returned. Default `String`. */
  format?: (value: unknown) => string;
  /** Values a watch expression may read besides the function's own scope, for
   *  data the algorithm does not hold (a tree flattened for the drawing). */
  context?: Record<string, unknown>;
  /** Beats allowed before the run is refused. The gates set this so a runaway
   *  trace fails with a message instead of eating memory. */
  maxSteps?: number;
}

export interface Program {
  trace: Trace;
  /** The source as shown: marker lines removed, everything else untouched. */
  display: string[];
}

/**
 * Execute a source string and record a step at every `// @step` line.
 *
 * One artifact, not two: the text that runs and the text on screen are the same
 * string. A beat's line number is derived from the text - it is the statement
 * immediately above the marker, in displayed coordinates - so no demo ever
 * passes a line number by hand.
 */
export function compileProgram(opts: RunOptions): CompiledProgram {
  compiled += 1;
  const lines = opts.source.replace(/\r\n/g, "\n").split("\n");
  const capture =
    "{" +
    opts.watch
      .map((entry) =>
        typeof entry === "string"
          ? entry + ": () => " + entry
          : entry.name + ": (beat) => (" + entry.expr + ")",
      )
      .join(", ") +
    "}";

  const display: string[] = [];
  const displayLine = new Map<number, number>();
  const executed: string[] = [];

  const scan = scanStatements(lines);

  lines.forEach((line, index) => {
    const marker = line.match(STEP_MARKER);
    if (marker) {
      const indent = line.length - line.trimStart().length;
      const above = statementBefore(scan, index);
      const shown = above < 0 ? 1 : (displayLine.get(above) ?? 1);
      const pad = " ".repeat(indent);
      const call =
        "__hit(" + JSON.stringify(marker[1]) + ", " + String(shown) + ", " + capture + ");";
      // A beat may say when it happens: `// @step name if <expression>`.
      executed.push(pad + (marker[2] ? "if (" + marker[2] + ") " + call : call));
      return;
    }
    displayLine.set(index, display.length + 1);
    display.push(line);
    executed.push(line);
  });

  const recorder = new Recorder({ title: opts.title, code: display, input: opts.input });

  /**
   * Read one watched value. A name that is not declared yet at this beat - a
   * temporal dead zone, or an expression over one - is recorded as undefined,
   * not thrown: the beat still happened.
   *
   * Nothing is kept between beats here. An expression that builds a new array
   * every beat needs no help to keep its id, because the id comes from the slot
   * the value is recorded in, and the slot is the same at every beat.
   */
  const read = (thunk: (beat: string) => unknown, beat: string): unknown => {
    try {
      return thunk(beat);
    } catch {
      return undefined;
    }
  };

  let beats = 0;
  const ceiling = opts.maxSteps ?? DEFAULT_MAX_STEPS;
  const hit: Hit = (name, line, thunks) => {
    beats += 1;
    if (beats > ceiling) {
      throw new Error(
        "the run passed the step ceiling of " + String(ceiling) + " beats, so it is not drawable",
      );
    }
    const vars: Record<string, unknown> = {};
    for (const key of Object.keys(thunks)) vars[key] = read(thunks[key], name);
    recorder.step(line, name, opts.notes[name] ?? name, vars);
  };

  // The source is the demo's own text, so this is not user input: it is how the
  // displayed code and the executed code stay one artifact instead of two.
  const context = opts.context ?? {};
  const contextKeys = Object.keys(context);
  const body = [
    contextKeys.length > 0 ? "const { " + contextKeys.join(", ") + " } = __ctx;" : "",
    ...executed,
    "return " + opts.entry + ";",
  ].join("\n");
  return {
    body,
    display,
    ctx: context,
    hit,
    finish: (result: unknown) =>
      recorder.finish(opts.format ? opts.format(result) : String(result)),
  };
}

/**
 * Everything one run needs, as text and closures, without running it.
 *
 * `runProgram` runs this in place. The gates hand `body` to a sandbox with a
 * timeout and a step ceiling, so an accidental infinite loop fails a gate
 * instead of hanging the process that runs it.
 */
export interface CompiledProgram {
  /** Statements to execute, with `__ctx` and `__hit` in scope; returns `entry`. */
  body: string;
  /** The source as shown, markers removed. */
  display: string[];
  /** Values a watch expression may read besides the function's own scope. */
  ctx: Record<string, unknown>;
  /** Capture one beat. */
  hit: Hit;
  /** Turn what `entry` returned into a trace. */
  finish: (result: unknown) => Trace;
}

/** Execute a source string and record a step at every `// @step` line. */
export function runProgram(opts: RunOptions): Program {
  const compiled = compileProgram(opts);
  const factory = Function("__ctx", "__hit", compiled.body) as (
    ctx: Record<string, unknown>,
    hit: Hit,
  ) => (...args: unknown[]) => unknown;
  const result = factory(compiled.ctx, compiled.hit)(...opts.args);
  return { trace: compiled.finish(result), display: compiled.display };
}
