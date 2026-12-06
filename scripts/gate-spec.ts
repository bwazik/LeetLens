#!/usr/bin/env tsx
/**
 * The B-tier for a spec problem, run in a child process with an empty environment
 * (the spec's code is a model's, and it runs here).
 *
 *   tsx scripts/gate-spec.ts <src/problems or .scratch>/<number>-<slug> [--record] [--readable]
 *   (a draft is checked in .scratch, which git ignores, and moves to src/problems only after it passes)
 *
 * It reads `spec.json` and `facts.json` from that folder, builds the same DemoSpec
 * the site builds, and runs:
 *
 *   B1 execute    each approach on the demo input and every example; a throwing marker
 *                 guard is `if-throws` and names the marker key and the input
 *   B2 examples   each answer against LeetCode's, under the spec's `compare` mode
 *   B5 band       beats on the demo input, 5 up to `beats ?? 16`, with the counts
 *   B10 repro     two builds give byte-identical plans
 *   and the repo's own gates, named by their B id: contract B8, differential B3,
 *   mutation B4, visible B6, reach B7, golden B11. The rest keep their own name.
 *
 * `--record` writes the golden for each approach first, as gate-folder does.
 * Prints one JSON object on the last line of stdout.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { initialValues } from "../src/lib/demo";
import { runGates, type GateResult } from "./gates-core";
import { mutationGate } from "./generate/mutate";
import { compileProgram } from "../src/lib/trace/run";
import { TRACE_SCHEMA } from "../src/lib/trace/index";
import { FactsSchema, ProblemSpecSchema } from "../src/lib/spec/schema";
import { referenceAnswer, specToDemo } from "../src/lib/spec/specToDemo";
import { sameUnder } from "../src/lib/answer-modes";
import { runInSandbox } from "./sandbox";
import { diagnose, type Answer, type ExampleAnswers } from "./generate/diagnose";
import type { ProblemFacts } from "./leetcode/facts";

const dir = process.argv[2] ?? "";
const record = process.argv.includes("--record");
const readable = process.argv.includes("--readable");
if (!/^(src\/problems|\.scratch)\/[0-9]+-[a-z0-9-]+$/.test(dir)) {
  console.error(
    "usage: tsx scripts/gate-spec.ts <src/problems|.scratch>/<number>-<slug> [--record] [--readable]",
  );
  process.exit(2);
}

export interface SpecGate {
  id: string;
  gate: string;
  ok: boolean;
  message: string;
  /** For B1: which rule, so a signature does not depend on the wording. */
  rule?: string;
  /** True when the check could not run yet. That is not a failure and not a pass. */
  skipped?: boolean;
  /** Lines worth a look that do not refuse the landing. */
  warnings?: string[];
}

const MIN_BEATS = 3;
const MAX_BEATS = 16;

const BY_NAME: Record<string, string> = {
  contract: "B8",
  differential: "B3",
  mutation: "B4",
  visible: "B6",
  reach: "B7",
  // The legacy beats gate is not the plan's B5: it asks for a marker inside every loop
  // body, which is another rule. Two gates sharing one id made a skip name both at once.
  beats: "L-beats",
  goldens: "B11",
};
/** The repo's execute and examples gates are replaced by B1 and B2, which carry structure the gates' text does not. */
const REPLACED = new Set(["execute", "examples"]);

/** The marker key whose `if` guard threw: the error's line in the program, looked up in the table of guard lines. */
function guardKey(error: unknown, source: string): string | null {
  const stack = String((error as { stack?: string }).stack ?? "");
  const line = /(?:source\.js|<anonymous>):(\d+)/.exec(stack);
  if (!line) return null;
  const body = compileProgram({
    title: "guard",
    input: "",
    source,
    entry: "",
    args: [],
    watch: [],
    notes: {},
  }).body.split("\n");
  // The program is wrapped in two lines before the body, so body line N is program line N + 2.
  const at = Number(line[1]) - 3;
  const text = body[at] ?? "";
  const key = /^\s*if \(.*\) __hit\("([A-Za-z0-9_-]+)"/.exec(text);
  return key ? (key[1] ?? null) : null;
}

function main(): void {
  const root = process.cwd();
  const problem = ProblemSpecSchema.parse(
    JSON.parse(readFileSync(join(root, dir, "spec.json"), "utf8")),
  );
  const facts = FactsSchema.parse(
    JSON.parse(readFileSync(join(root, dir, "facts.json"), "utf8")),
  ) as unknown as ProblemFacts;
  // A draft in .scratch is a new problem: the picker chooses its default input. A
  // problem already in src/problems keeps the first example's values, so no golden moves.
  // A draft in .scratch whose run asked for the picker is a new problem, and the picker
  // chooses its default input. A problem already in src/problems keeps the first
  // example's values, so no golden moves; the generator sets the variable for a draft.
  const pickInput = dir.startsWith(".scratch") && process.env.LEETLENS_PICK_INPUT === "1";
  const demo = specToDemo(problem, facts, {
    verified: new Date().toISOString().slice(0, 10),
    pickInput,
  });

  if (record) {
    const goldenDir = join(root, "src", "demos", "__golden__");
    mkdirSync(goldenDir, { recursive: true });
    const values = initialValues(demo);
    for (const approach of demo.approaches) {
      const plan = approach.build(values);
      const golden = {
        schema: TRACE_SCHEMA,
        demo: plan.id,
        input: plan.input,
        result: plan.result,
        steps: plan.steps,
      };
      writeFileSync(
        join(goldenDir, demo.id + "." + approach.id + ".trace.json"),
        JSON.stringify(golden, null, 2) + "\n",
      );
    }
  }

  const gates: SpecGate[] = [];
  const b1: string[] = [];
  const b1rules = new Set<string>();
  const b2: string[] = [];
  const b5: string[] = [];
  const rows: ExampleAnswers[] = [];
  const defaults = initialValues(demo);

  const run = (
    approach: (typeof demo.approaches)[number],
    values: Record<string, string>,
    where: string,
  ): Answer => {
    try {
      const setup = approach.setup(values);
      const out = runInSandbox(
        {
          title: demo.label,
          input: JSON.stringify(values),
          source: approach.run.source,
          entry: approach.run.entry,
          watch: approach.run.watch,
          notes: approach.run.notes,
          ...setup,
        },
        { maxSteps: 5000 },
      );
      if (where === "the demo input") {
        const ceiling = approach.beats ?? MAX_BEATS;
        if (out.steps < MIN_BEATS || out.steps > ceiling)
          b5.push(
            approach.id +
              ": " +
              String(out.steps) +
              " beats on the demo input, outside " +
              String(MIN_BEATS) +
              "-" +
              String(ceiling) +
              ". Place a marker after each visible state change",
          );
      }
      return { ok: true, text: out.result };
    } catch (error) {
      const message = String((error as Error).message);
      const cause = (error as { cause?: unknown }).cause ?? error;
      const key = guardKey(cause, approach.run.source);
      const stage = /: (analyze|resolve|adapt|layout|run): /.exec(message)?.[1];
      if (key) {
        b1rules.add("if-throws");
        b1.push(
          approach.id + ": the guard on marker " + key + " threw on " + where + ": " + message,
        );
      } else if (stage && stage !== "run") {
        b1rules.add("compile-" + stage);
        b1.push(approach.id + " on " + where + ": " + message);
      } else if (/did not finish/.test(message)) {
        b1rules.add("timeout");
        b1.push(approach.id + " on " + where + ": " + message);
      } else {
        b1rules.add("throws");
        b1.push(approach.id + " on " + where + ": " + message);
      }
      return { ok: false, error: message };
    }
  };

  for (const approach of demo.approaches) run(approach, defaults, "the demo input");
  demo.examples.forEach((example, index) => {
    const solutions: Record<string, Answer> = {};
    for (const approach of demo.approaches)
      solutions[approach.id] = run(
        approach,
        example.input,
        "example " + String(index + 1) + " " + JSON.stringify(example.input),
      );
    let reference: Answer;
    try {
      reference = { ok: true, text: referenceAnswer(problem, facts, example.input) };
    } catch (error) {
      reference = { ok: false, error: String((error as Error).message) };
    }
    rows.push({ example: index + 1, expected: example.result, reference, solutions });
    for (const [id, answer] of Object.entries(solutions))
      if (answer.ok && !sameUnder(problem.compare, answer.text, example.result))
        b2.push(
          id +
            " on example " +
            String(index + 1) +
            ": returned " +
            answer.text.trim() +
            ", LeetCode says " +
            example.result,
        );
  });

  gates.push({
    id: "B1",
    gate: "execute",
    ok: b1.length === 0,
    message: b1.length
      ? b1.slice(0, 3).join("; ")
      : "every approach ran on the demo input and every example",
    rule: [...b1rules].sort().join(",") || undefined,
  });
  gates.push({
    id: "B2",
    gate: "examples",
    ok: b2.length === 0,
    message: b2.length
      ? b2.slice(0, 3).join("; ")
      : String(demo.examples.length) + " examples match LeetCode under " + problem.compare,
  });
  gates.push({
    id: "B5",
    gate: "band",
    ok: b5.length === 0,
    message: b5.length ? b5.join("; ") : "within " + String(MIN_BEATS) + " and the ceiling",
  });

  // B10: two builds, byte-identical.
  const repro: string[] = [];
  for (const approach of demo.approaches) {
    try {
      const a = JSON.stringify(approach.build(defaults));
      const b = JSON.stringify(approach.build(defaults));
      if (a !== b) repro.push(approach.id + ": two runs on the same input gave different plans");
    } catch {
      /* a run that throws is B1's finding */
    }
  }
  gates.push({
    id: "B10",
    gate: "repro",
    ok: repro.length === 0,
    message: repro.length ? repro.join("; ") : "two builds are byte-identical",
  });

  // B11 for a new problem: no golden exists until the land step records one, after
  // the owner's go ahead. Missing is skipped, not failed. A partial set is a real
  // failure, because a golden for one approach and not another means drift.
  const goldens = demo.approaches.map((approach) => demo.id + "." + approach.id + ".trace.json");
  const onDisk = goldens.filter((file) =>
    existsSync(join(root, "src", "demos", "__golden__", file)),
  );
  const noGolden = !record && onDisk.length === 0;

  // A folder that carries `generated` was written by the spec path, so the gates that
  // only apply to generated folders are held to it. Without the block it is a legacy
  // folder, and those checks skip.
  const generated = Boolean(problem.generated);
  const legacy: GateResult[] = [
    ...runGates(demo, { requireState: generated, requireReadable: generated || readable }).filter(
      (g) => !REPLACED.has(g.gate) && !(noGolden && g.gate === "goldens"),
    ),
    mutationGate(demo),
  ];
  for (const g of legacy)
    gates.push({
      // Each legacy gate keeps its own id, so a skip names exactly one check.
      id: BY_NAME[g.gate] ?? "L-" + g.gate,
      gate: g.gate,
      ok: g.ok,
      message: g.message,
      ...(g.skipped ? { skipped: true } : {}),
      ...(g.warnings === undefined ? {} : { warnings: g.warnings }),
    });
  if (noGolden)
    gates.push({
      id: "B11",
      gate: "goldens",
      ok: true,
      skipped: true,
      message: "no golden recorded yet: the land step records it after the owner says go",
    });

  const diagnosis = diagnose(rows, problem.compare);
  const failed = gates.filter((g) => !g.ok);
  console.log(JSON.stringify({ id: demo.id, ok: failed.length === 0, gates, diagnosis }));
}

try {
  main();
} catch (error) {
  console.log(
    JSON.stringify({
      id: null,
      ok: false,
      gates: [
        {
          id: "load",
          gate: "load",
          ok: false,
          message: String((error as Error).message).slice(0, 600),
        },
      ],
    }),
  );
}
process.exit(0);
