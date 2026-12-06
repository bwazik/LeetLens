/**
 * specToDemo.ts - a ProblemSpec and its facts in, a DemoSpec out.
 *
 * The site, the registry and the gates already speak DemoSpec, so a spec problem
 * is adapted to it and nothing else changes. Everything here is read from the
 * spec or the facts: the fields from the signature, the default input and the
 * examples from the facts' examples, the link from the facts' url. Nothing is
 * written by hand per problem, and nothing is guessed: an input that does not
 * parse for its LeetCode type throws, and the caller keeps the last plan.
 *
 * The codec lives under scripts/leetcode (M3) and imports nothing, so it is
 * shared as it is; the facts are used for their types only.
 */
import { parseValue } from "../../../scripts/leetcode/codec";
import type { ProblemFacts } from "../../../scripts/leetcode/facts";
import type {
  ApproachSpec,
  DemoExample,
  DemoField,
  DemoSpec,
  RunSetup,
  StateEntry,
  StructureKind,
} from "../demo";
import { sameUnder } from "../answer-modes";
import { narrowByExamples, parseBounds, pickInput, sampleValues, type Domain } from "./bounds";

/** A small deterministic generator, so a picked default input is the same on every build. */
function seededRandom(seed: number): () => number {
  let state = (seed % 2147483647) + 1;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}
import { formatText } from "../format";
import type { Provenance } from "../provenance";
import { runProgram } from "../trace";
import { buildWalk, type CompileInput } from "./build";
import type { ProblemSpec, WalkSpec } from "./schema";
import { contextFor } from "./tones";

export interface SpecToDemoOptions {
  /** The date the gates last passed on this problem (provenance). */
  verified: string;
  /**
   * Choose the default input with the picker instead of taking the first example's
   * values. On for a new spec draft only: turning it on for a problem already in the
   * repo changes its default input and therefore its recorded golden.
   */
  pickInput?: boolean;
}

/** LeetCode's type name as the short hint beside a field: "integer[]" is "int[]". */
export function hintOf(type: string): string {
  return type
    .replace(/integer/g, "int")
    .replace(/boolean/g, "bool")
    .replace(/double/g, "float");
}

/** A value as the text a field holds: LeetCode's own literal form, no spaces. */
export function fieldText(value: unknown): string {
  return JSON.stringify(value);
}

/** The text of a result, the same way for a run and for an example. */
export function resultText(value: unknown): string {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean"
    ? formatText(value)
    : fieldText(value);
}

const KIND_OF: Record<string, StructureKind> = {
  array: "row",
  stack: "stack",
  queue: "queue",
  map: "map",
  set: "set",
  scalar: "scalar",
};

/** The arguments a set of typed values stands for. A bad value throws a sentence. */
export function argsOf(facts: ProblemFacts, values: Record<string, string>): unknown[] {
  return facts.signature.params.map((param) => {
    const text = (values[param.name] ?? "").trim();
    if (text === "")
      throw new Error("Type a value for " + param.name + " (" + hintOf(param.type) + ").");
    try {
      return parseValue(param.type, text);
    } catch (error) {
      throw new Error(
        param.name +
          ": " +
          (error as Error).message +
          " (a " +
          hintOf(param.type) +
          ", for example " +
          fieldText(facts.examples[0]?.args[param.name]) +
          ")",
        { cause: error },
      );
    }
  });
}

function approachOf(
  walk: WalkSpec,
  problem: ProblemSpec,
  facts: ProblemFacts,
  firstValues: Record<string, string>,
): ApproachSpec {
  const entry = facts.signature.name;
  const inputOf = (args: unknown[]) => args.map((a) => fieldText(a)).join(", ");
  const compileInput = (values: Record<string, string>): CompileInput => {
    const args = argsOf(facts, values);
    return {
      entry,
      args,
      title: String(facts.number) + ". " + facts.title,
      input: inputOf(args),
      format: resultText,
      maxSteps: 5000,
    };
  };

  // One compile on the default input settles what the run records and what is
  // drawn. It runs on first use, so importing the registry still runs nothing.
  let settled: Extract<ReturnType<typeof buildWalk>, { ok: true }> | undefined;
  const first = () => {
    if (settled) return settled;
    const compiled = buildWalk(walk, compileInput(firstValues));
    if (!compiled.ok)
      throw new Error(
        problem.number + " " + walk.id + ": " + compiled.stage + ": " + compiled.errors.join(" | "),
        { cause: compiled.cause },
      );
    settled = compiled;
    return compiled;
  };

  const approach: ApproachSpec = {
    id: walk.id,
    label: walk.label,
    summary: walk.summary,
    build: (values) => {
      const compiled = buildWalk(walk, compileInput(values));
      if (!compiled.ok)
        throw new Error("This input cannot be drawn: " + compiled.errors.join(" | "), {
          cause: compiled.cause,
        });
      return compiled.plan;
    },
    setup: (values): RunSetup => ({
      args: argsOf(facts, values),
      context: contextFor(first().run.context),
      format: resultText,
    }),
    run: { source: walk.code.join("\n"), entry, watch: [], notes: {} },
    ...(walk.notes && Object.keys(walk.notes).length > 0 ? { whys: walk.notes } : {}),
    ...(walk.beats ? { beats: walk.beats } : {}),
  };
  // `run.watch` and `state` come from the compile, so they are read on demand.
  Object.defineProperty(approach.run, "watch", { enumerable: true, get: () => first().run.watch });
  Object.defineProperty(approach, "state", {
    enumerable: true,
    get: (): StateEntry[] =>
      first().plan.views.map((view) => ({
        name: view.id,
        kind: KIND_OF[view.kind] ?? "scalar",
        view: view.id,
      })),
  });
  return approach;
}

/** The reference answer for a set of values, by running the spec's own reference code. */
export function referenceAnswer(
  problem: ProblemSpec,
  facts: ProblemFacts,
  values: Record<string, string>,
): string {
  const { trace } = runProgram({
    title: "reference",
    input: "",
    source: problem.reference.join("\n"),
    entry: facts.signature.name,
    args: argsOf(facts, values),
    watch: [],
    notes: {},
    format: resultText,
  });
  return trace.meta.result;
}

/** The differential check: the solution's answer against the reference's, under the spec's `compare` mode. */
function referenceCheck(problem: ProblemSpec, facts: ProblemFacts): DemoSpec["checkReference"] {
  return (values, result) => {
    const expected = referenceAnswer(problem, facts, values);
    return sameUnder(problem.compare, result, expected)
      ? null
      : "said " + result.trim() + ", but the reference says " + expected;
  };
}

/** The domain a problem's constraints describe, mined once per spec. */
function domainOf(facts: ProblemFacts): Domain {
  const parsed = parseBounds(facts.constraints ?? []);
  return narrowByExamples(parsed, facts.examples);
}

export function specToDemo(
  problem: ProblemSpec,
  facts: ProblemFacts,
  options: SpecToDemoOptions,
): DemoSpec {
  if (problem.number !== facts.number)
    throw new Error(
      "spec is for " + String(problem.number) + " but its facts are for " + String(facts.number),
    );
  const first = facts.examples[0];
  if (!first) throw new Error(String(facts.number) + ": the facts hold no example to start from");

  const firstValues = Object.fromEntries(
    facts.signature.params.map((param) => [param.name, fieldText(first.args[param.name])]),
  );

  const approaches = problem.approaches.map((walk) =>
    approachOf(walk, problem, facts, firstValues),
  );

  // The default input: the first example's values, unless this is a new draft and the
  // picker is on. The picker asks the walk how many beats a candidate input produces.
  let defaults = firstValues;
  let inputShort = false;
  if (options.pickInput === true) {
    const firstParam = facts.signature.params[0]?.name ?? "";
    const exampleArray = first.args[firstParam];
    const picked = pickInput(
      facts.signature.params,
      domainOf(facts),
      (values) => approaches[0]?.build(values).steps.length ?? 0,
      seededRandom(facts.number),
      Array.isArray(exampleArray) ? exampleArray.length : undefined,
    );
    if (picked.size > 0) {
      defaults = picked.values;
      inputShort = picked.short;
    }
  }

  const fields: DemoField[] = facts.signature.params.map((param) => ({
    name: param.name,
    label: param.name,
    hint: hintOf(param.type),
    value: defaults[param.name] ?? fieldText(first.args[param.name]),
    placeholder: fieldText(first.args[param.name]),
  }));
  const examples: DemoExample[] = facts.examples.map((example) => ({
    input: Object.fromEntries(
      facts.signature.params.map((p) => [p.name, fieldText(example.args[p.name])]),
    ),
    result: resultText(example.expected),
  }));

  const id = facts.slug + "-" + String(facts.number);
  const provenance: Provenance = {
    id,
    title: String(facts.number) + " · " + facts.title,
    statement: { url: facts.url, fetched: false },
    examples: "parsed from LeetCode",
    approaches: problem.approaches.map((walk) => ({
      id: walk.id,
      source: problem.generated ? "drafted, reviewed by hand" : "written here",
    })),
    verified: options.verified,
  };

  return {
    id,
    label: String(facts.number) + " · " + facts.title,
    fields,
    approaches,
    defaultApproach: approaches[0].id,
    provenance,
    examples,
    // The generator lives in bounds.ts: it reads the constraints instead of feeding
    // every problem the same small unconstrained input.
    randomValues: (random) => sampleValues(facts.signature.params, domainOf(facts), random),
    ...(domainOf(facts).unaccounted.length > 0
      ? { unaccountedConstraints: domainOf(facts).unaccounted }
      : {}),
    checkReference: referenceCheck(problem, facts),
    ...(options.pickInput === true ? { inputShort } : {}),
  };
}
