/**
 * static.ts - stage S3: checks A2 to A4 over a draft, in milliseconds.
 *
 * No model code runs here. The per-approach checks are analyzeWalk's (names,
 * scope, markers); this file adds what only the whole draft can say: the reference
 * and each solution define the function the facts name, with its parameter count.
 *
 * Every failure carries its check id and a stable rule id. The controller reads
 * those, never the message text: a signature is a hash of the sorted
 * (check, rule) pairs, so the same failure worded differently is still the
 * same failure. The messages carry the allowed names, for the repair prompt.
 *
 * What is not here, and why: "as and overlays fit" and "the layout fits LIMITS"
 * need a recording of the run, so they are stages of the compile (kinds.ts,
 * layout.ts) and report as B1 failures. "Every collection the code keeps is
 * watched or explicitly ignored" is a warning: the schema has no way to say
 * "ignored" yet.
 */
import { createHash } from "node:crypto";
import ts from "typescript";
import { analyzeWalk, type Analysis, type Issue } from "../../src/lib/spec/analyze";
import type { DraftBundle } from "../../src/lib/spec/schema";
import { formatViolation } from "./violation";

type Signature = { name: string; params: { name: string }[] };

export interface StaticIssue extends Issue {
  /** "reference", or "approach <id>". */
  where: string;
}

export interface StaticResult {
  ok: boolean;
  issues: StaticIssue[];
  /** Not failures: a collection the code keeps that nothing draws. */
  warnings: string[];
  /** Hash of the sorted (check, rule) pairs. Empty when ok. */
  signature: string;
  analyses: Record<string, Analysis>;
}

/** The entry function's parameter count in `source`, or null when it is not defined. */
function arityOf(source: string, entry: string): number | null {
  const file = ts.createSourceFile("code.ts", source, ts.ScriptTarget.Latest, true);
  for (const statement of file.statements)
    if (ts.isFunctionDeclaration(statement) && statement.name?.text === entry)
      return statement.parameters.length;
  return null;
}

/** The reference has no markers or watch, so only the scope rules (A3) apply to it. */
function referenceIssues(lines: string[], entry: string): Issue[] {
  const pseudo = {
    schema: 1 as const,
    id: "reference",
    label: "reference",
    summary: "reference",
    complexity: { time: "-", space: "-" },
    code: lines,
    watch: ["_"],
  };
  return analyzeWalk(pseudo, entry).issues.filter((i) => i.check === "A3");
}

export function checkStatic(bundle: DraftBundle, signature: Signature): StaticResult {
  const issues: StaticIssue[] = [];
  const warnings: string[] = [];
  const analyses: Record<string, Analysis> = {};
  const want = signature.params.length;

  const addArity = (where: string, lines: string[]): void => {
    const got = arityOf(lines.join("\n"), signature.name);
    if (got !== null && got !== want)
      issues.push({
        where,
        check: "A3",
        rule: "arity",
        message:
          signature.name +
          " takes " +
          String(got) +
          " parameter(s) but the problem has " +
          String(want) +
          ": " +
          signature.params.map((p) => p.name).join(", "),
      });
  };

  for (const issue of referenceIssues(bundle.reference, signature.name))
    issues.push({ ...issue, where: "reference" });
  addArity("reference", bundle.reference);

  for (const walk of bundle.approaches) {
    const where = "approach " + walk.id;
    const analysis = analyzeWalk(walk, signature.name);
    analyses[walk.id] = analysis;
    for (const issue of analysis.issues) issues.push({ ...issue, where });
    for (const name of analysis.unwatched)
      warnings.push(where + ": " + name + " is kept by the code but nothing draws it");
    addArity(where, walk.code);
  }

  return {
    ok: issues.length === 0,
    issues,
    warnings,
    signature: issues.length === 0 ? "" : signatureOf(issues),
    analyses,
  };
}

/** A signature from "check:rule" pairs: the same pairs give the same hash, in any order. */
export function hashPairs(pairs: string[]): string {
  return createHash("sha1")
    .update([...new Set(pairs)].sort().join("|"))
    .digest("hex")
    .slice(0, 12);
}

/** The same failures give the same signature, however the message is worded. */
export function signatureOf(issues: Issue[]): string {
  return hashPairs(issues.map((i) => i.check + ":" + i.rule));
}

/**
 * One line per failure for a repair prompt: the rule, where in the draft it sits, what
 * was found there, what the rule allows, and the fix. See violation.ts for the shape.
 */
export function digestOf(issues: StaticIssue[], limit = 8): string[] {
  const lines = issues.slice(0, limit).map(formatViolation);
  if (issues.length > limit) lines.push("and " + String(issues.length - limit) + " more");
  return lines;
}
