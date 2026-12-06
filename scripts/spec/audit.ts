#!/usr/bin/env tsx
/**
 * The strict gate list over every problem, with no model calls.
 *
 *   tsx scripts/spec/audit.ts [--json <path>] [--write-exemptions]
 *
 * Three corpora, one list of gates:
 *   legacy     every registered demo (src/demos), with its own approach builds
 *   converted  the five approaches that have a conversion (scripts/spec/convert.ts)
 *   spec       every folder in src/problems that carries a spec.json
 *
 * The point is the count per check id. A rule that refuses many legacy walks is a
 * rule that is wrong in general, not in one draft; a rule that refuses one is a
 * draft's problem. Legacy failures are recorded in legacy-exemptions.json with a
 * reason each, and the audit separates a known failure from a new one.
 *
 * It prints a matrix (one line per problem and approach, failing gates named) and a
 * count per gate id, then a JSON summary.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { PROBLEMS } from "../../src/demos";
import type { DemoSpec } from "../../src/lib/demo";
import { FactsSchema, ProblemSpecSchema } from "../../src/lib/spec/schema";
import { specToDemo } from "../../src/lib/spec/specToDemo";
import { runGates, type GateResult } from "../gates-core";
import { mutationGate } from "../generate/mutate";
import { CONVERSIONS } from "./convert";
import { convertedDemo, convertedKeys } from "./converted";

const root = resolve(__dirname, "..", "..");
const EXEMPTIONS = join(root, "scripts", "spec", "legacy-exemptions.json");
const jsonAt = process.argv.indexOf("--json");
const jsonPath = jsonAt === -1 ? undefined : process.argv[jsonAt + 1];
const writeExemptions = process.argv.includes("--write-exemptions");
/** Which corpus to run: all three by default, one at a time when the legacy set is slow. */
const corpusAt = process.argv.indexOf("--corpus");
const only = corpusAt === -1 ? undefined : process.argv[corpusAt + 1];
/** A slice of the legacy registry, so a long run can be split across calls. */
const fromAt = process.argv.indexOf("--from");
const toAt = process.argv.indexOf("--to");
const from = fromAt === -1 ? 0 : Number(process.argv[fromAt + 1]);
const to = toAt === -1 ? Number.MAX_SAFE_INTEGER : Number(process.argv[toAt + 1]);

/** The gate's id, the same mapping gate-spec uses, so the counts read the same everywhere. */
const BY_NAME: Record<string, string> = {
  contract: "B8",
  differential: "B3",
  mutation: "B4",
  visible: "B6",
  reach: "B7",
  beats: "L-beats",
  goldens: "B11",
};

export type Outcome = "pass" | "fail" | "skip";

export interface Row {
  corpus: "legacy" | "converted" | "spec";
  problem: string;
  approach: string;
  gate: string;
  outcome: Outcome;
  message: string;
}

interface Exemption {
  demo: string;
  approach: string;
  gate: string;
  reason: string;
}

function gatesOf(spec: DemoSpec): GateResult[] {
  const values = { requireState: true };
  return [...runGates(spec, values), mutationGate(spec)];
}

/**
 * The approaches a gate's message blames, when it names them. Every line the gates
 * write starts with the approach id, so an exemption can be kept for the approach
 * that failed and a new failure in a sibling approach is not hidden behind it.
 */
function namedIn(message: string, ids: string[]): string | undefined {
  const found = ids.filter((id) => message.includes(id + ": "));
  return found.length === 0 ? undefined : found.sort().join(",");
}

function rowsOf(corpus: Row["corpus"], spec: DemoSpec): Row[] {
  const out: Row[] = [];
  let gates: GateResult[];
  try {
    gates = gatesOf(spec);
  } catch (error) {
    for (const approach of spec.approaches)
      out.push({
        corpus,
        problem: spec.id,
        approach: approach.id,
        gate: "load",
        outcome: "fail",
        message: String((error as Error).message).slice(0, 300),
      });
    return out;
  }
  const failed: string[] = [];
  const skipped: string[] = [];
  for (const gate of gates) {
    const id = BY_NAME[gate.gate] ?? "L-" + gate.gate;
    // A legacy demo declares no `state`, so the strict state gate refuses all of them
    // by construction. Counting that as a failure would say the rule is wrong in
    // general when it only says the old folders never made the declaration.
    const notApplicable = corpus === "legacy" && gate.gate === "state";
    if (gate.skipped || notApplicable) skipped.push(id);
    else if (!gate.ok) failed.push(id);
    out.push({
      corpus,
      problem: spec.id,
      approach:
        namedIn(
          gate.message,
          spec.approaches.map((a) => a.id),
        ) ?? "all",
      gate: id,
      outcome: gate.skipped || notApplicable ? "skip" : gate.ok ? "pass" : "fail",
      message: gate.message.slice(0, 1500),
    });
  }
  // Printed as it finishes, so a run that is cut short still says what it measured.
  console.log(
    corpus +
      " " +
      spec.id +
      " / " +
      spec.approaches.map((a) => a.id).join(",") +
      " | " +
      String(gates.length - failed.length - skipped.length) +
      "/" +
      String(gates.length) +
      " pass" +
      (failed.length ? " | FAIL " + failed.join(",") : "") +
      (skipped.length ? " | skip " + skipped.join(",") : ""),
  );
  return out;
}

const rows: Row[] = [];

// 1. Legacy: every registered demo, with its own builds.
if (only === undefined || only === "legacy")
  for (const demo of PROBLEMS.slice(from, to)) rows.push(...rowsOf("legacy", demo));

// 2. Converted: the five walks that already shipped, expressed as specs.
const problems = new Map(PROBLEMS.map((demo) => [demo.id, demo]));
for (const [demoId, approachId] of only === undefined || only === "converted"
  ? convertedKeys(CONVERSIONS)
  : []) {
  const demo = problems.get(demoId);
  if (demo === undefined) {
    rows.push({
      corpus: "converted",
      problem: demoId,
      approach: approachId,
      gate: "load",
      outcome: "fail",
      message: "the conversion names a demo that is not registered",
    });
    continue;
  }
  rows.push(...rowsOf("converted", convertedDemo(demo, approachId)));
}

// 3. Spec: every folder in src/problems that carries a spec.
const specRoot = join(root, "src", "problems");
for (const folder of only === undefined || only === "spec"
  ? readdirSync(specRoot, { withFileTypes: true })
  : []) {
  if (!folder.isDirectory()) continue;
  const dir = join(specRoot, folder.name);
  if (!existsSync(join(dir, "spec.json")) || !existsSync(join(dir, "facts.json"))) continue;
  const problem = ProblemSpecSchema.parse(JSON.parse(readFileSync(join(dir, "spec.json"), "utf8")));
  const facts = FactsSchema.parse(JSON.parse(readFileSync(join(dir, "facts.json"), "utf8")));
  const demo = specToDemo(problem, facts as never, {
    verified: new Date().toISOString().slice(0, 10),
    pickInput: false,
  });
  rows.push(...rowsOf("spec", demo));
}

// Counts per check id, split by corpus: the number that says whether a rule is wrong
// in general (many legacy walks) or in one draft.
const ids = [...new Set(rows.map((row) => row.gate))];
const counts = ids.map((id) => {
  const of = (corpus: Row["corpus"], outcome: Outcome): number =>
    rows.filter((row) => row.gate === id && row.corpus === corpus && row.outcome === outcome)
      .length;
  return {
    gate: id,
    legacyFail: of("legacy", "fail"),
    legacyPass: of("legacy", "pass"),
    convertedFail: of("converted", "fail"),
    convertedPass: of("converted", "pass"),
    specFail: of("spec", "fail"),
    specPass: of("spec", "pass"),
    skip: of("legacy", "skip") + of("converted", "skip") + of("spec", "skip"),
  };
});

// The exemptions: a legacy failure with a reason, kept so a new one stands out.
const known: Exemption[] = existsSync(EXEMPTIONS)
  ? (JSON.parse(readFileSync(EXEMPTIONS, "utf8")) as Exemption[])
  : [];
const key = (entry: { demo: string; approach: string; gate: string }) =>
  entry.demo + "/" + entry.approach + "/" + entry.gate;
const knownKeys = new Set(known.map(key));
const fresh = rows.filter(
  (row) =>
    row.corpus === "legacy" &&
    row.outcome === "fail" &&
    !knownKeys.has(key({ ...row, demo: row.problem })),
);

if (writeExemptions) {
  const missing: Exemption[] = rows
    .filter((row) => row.corpus === "legacy" && row.outcome === "fail")
    .filter((row) => !knownKeys.has(key({ ...row, demo: row.problem })))
    .map((row) => ({ demo: row.problem, approach: row.approach, gate: row.gate, reason: "" }));
  const kept = known.filter((entry) =>
    rows.some(
      (row) =>
        row.corpus === "legacy" &&
        row.outcome === "fail" &&
        row.problem === entry.demo &&
        row.approach === entry.approach &&
        row.gate === entry.gate,
    ),
  );
  const all = [...kept, ...missing].sort((a, b) => key(a).localeCompare(key(b)));
  writeFileSync(EXEMPTIONS, JSON.stringify(all, null, 2) + "\n");
  console.log(
    "wrote " +
      String(all.length) +
      " exemptions (" +
      String(missing.length) +
      " new, " +
      String(known.length - kept.length) +
      " dropped because the failure is gone)",
  );
}

// The matrix: one line per problem and approach, the failing gates named.
const byProblem = new Map<string, Row[]>();
for (const row of rows) {
  const k = row.corpus + " " + row.problem + " / " + row.approach;
  byProblem.set(k, [...(byProblem.get(k) ?? []), row]);
}
for (const [k, list] of byProblem) {
  const failed = list.filter((row) => row.outcome === "fail").map((row) => row.gate);
  const skipped = list.filter((row) => row.outcome === "skip").map((row) => row.gate);
  console.log(
    k +
      " | " +
      String(list.length - failed.length - skipped.length) +
      "/" +
      String(list.length) +
      " pass" +
      (failed.length ? " | FAIL " + failed.join(",") : "") +
      (skipped.length ? " | skip " + skipped.join(",") : ""),
  );
}

console.log("\nper check id (fail / pass):");
for (const count of counts) {
  console.log(
    "  " +
      count.gate.padEnd(10) +
      " legacy " +
      String(count.legacyFail).padStart(2) +
      "/" +
      String(count.legacyPass).padStart(2) +
      "  converted " +
      String(count.convertedFail) +
      "/" +
      String(count.convertedPass) +
      "  spec " +
      String(count.specFail) +
      "/" +
      String(count.specPass) +
      "  skip " +
      String(count.skip),
  );
}

console.log(
  "\nnew legacy failures (not in legacy-exemptions.json): " +
    (fresh.length === 0 ? "none" : fresh.map((row) => row.problem + "/" + row.gate).join(", ")),
);

if (jsonPath !== undefined)
  writeFileSync(jsonPath, JSON.stringify({ counts, rows }, null, 2) + "\n");
