/**
 * Mutation check: break the solution a little, and the gates have to notice.
 *
 * A reference and a set of examples that let a broken solution through are not
 * checking anything, however green the gates are on the real one. Each mutant
 * changes one operator or one number in the SOURCE, outside strings and comments,
 * and a mutant is killed when the execute, differential or examples gate fails on it.
 */
import ts from "typescript";
import type { DemoSpec } from "../../src/lib/demo";
import {
  differentialGate,
  examplesGate,
  executeGate,
  type GateOptions,
  type GateResult,
} from "../gates-core";

export interface Mutant {
  /** Short, for a failure message: `< to <=` at line 4. */
  description: string;
  source: string;
}

const SWAPS = new Map<ts.SyntaxKind, string>([
  [ts.SyntaxKind.LessThanToken, "<="],
  [ts.SyntaxKind.LessThanEqualsToken, "<"],
  [ts.SyntaxKind.GreaterThanToken, ">="],
  [ts.SyntaxKind.GreaterThanEqualsToken, ">"],
  [ts.SyntaxKind.EqualsEqualsEqualsToken, "!=="],
  [ts.SyntaxKind.ExclamationEqualsEqualsToken, "==="],
  [ts.SyntaxKind.PlusToken, "-"],
  [ts.SyntaxKind.MinusToken, "+"],
  [ts.SyntaxKind.AmpersandAmpersandToken, "||"],
  [ts.SyntaxKind.BarBarToken, "&&"],
]);

/** Every single-token mutant of a source, in source order. */
export function allMutants(source: string): Mutant[] {
  const scanner = ts.createScanner(
    ts.ScriptTarget.ES2022,
    false,
    ts.LanguageVariant.Standard,
    source,
  );
  const out: Mutant[] = [];
  for (let kind = scanner.scan(); kind !== ts.SyntaxKind.EndOfFileToken; kind = scanner.scan()) {
    const start = scanner.getTokenStart();
    const end = scanner.getTokenEnd();
    const text = source.slice(start, end);
    let replacement: string | undefined = SWAPS.get(kind);
    if (kind === ts.SyntaxKind.NumericLiteral && /^\d+$/.test(text)) {
      replacement = String(Number(text) + 1);
    }
    if (replacement === undefined) continue;
    const line = source.slice(0, start).split("\n").length;
    out.push({
      description: text + " to " + replacement + " at line " + String(line),
      source: source.slice(0, start) + replacement + source.slice(end),
    });
  }
  return out;
}

/** At most `limit` mutants, spread evenly so the whole source is touched. */
export function mutants(source: string, limit = 12): Mutant[] {
  const all = allMutants(source);
  if (all.length <= limit) return all;
  const picked: Mutant[] = [];
  for (let index = 0; index < limit; index += 1) {
    const mutant = all[Math.floor((index * all.length) / limit)];
    if (mutant) picked.push(mutant);
  }
  return picked;
}

export interface MutationOptions extends GateOptions {
  limit?: number;
  /** A mutant that fails to compile or run counts as killed; this is the share that must be. */
  minKillRate?: number;
}

/** The mutation gate, for every approach of one problem. */
export function mutationGate(spec: DemoSpec, options: MutationOptions = {}): GateResult {
  const minRate = options.minKillRate ?? 0.5;
  const problems: string[] = [];
  const parts: string[] = [];
  for (const approach of spec.approaches) {
    const list = mutants(
      options.sourceOverride?.[approach.id] ?? approach.run.source,
      options.limit,
    );
    if (list.length === 0) {
      problems.push(approach.id + ": no mutants could be made, so nothing was checked");
      continue;
    }
    let killed = 0;
    const survived: string[] = [];
    for (const mutant of list) {
      const run: GateOptions = { ...options, sourceOverride: { [approach.id]: mutant.source } };
      const caught = [
        executeGate(spec, run),
        differentialGate(spec, run),
        examplesGate(spec, run),
      ].some((result) => !result.ok);
      if (caught) killed += 1;
      else survived.push(mutant.description);
    }
    parts.push(
      approach.id +
        ": " +
        String(killed) +
        " of " +
        String(list.length) +
        " broken versions caught",
    );
    if (killed / list.length < minRate || killed === 0) {
      problems.push(
        approach.id +
          ": only " +
          String(killed) +
          " of " +
          String(list.length) +
          " broken versions were caught; these got through: " +
          survived.slice(0, 3).join(", ") +
          ". Each of those changes left every answer on the random inputs and the worked examples as it was, so either the line does nothing (remove it) or checkReference and randomValues are too weak: compare the whole answer and make randomValues cover small, edge and repeated values",
      );
    }
  }
  return {
    gate: "mutation",
    ok: problems.length === 0,
    message: problems.length === 0 ? parts.join("; ") : problems.join("; "),
  };
}
