/**
 * Comparing two answers under a spec's `compare` mode.
 *
 * `exact` is the repo's one comparison (`sameAnswer`). The others are for problems
 * whose statement says "return the answer in any order" or "within 1e-5": answers
 * are compared as parsed values, never as strings, so the order or the last digits of
 * a correct answer cannot fail it. Wrong answers still differ: another element,
 * another count, another value beyond the tolerance.
 */
import { canonicalAnswer, sameAnswer } from "./answer";
import type { CompareMode } from "./spec/schema";

const FLOAT_TOLERANCE = 1e-5;

function parsed(text: string): unknown {
  try {
    return JSON.parse(text.trim());
  } catch {
    return undefined;
  }
}

const key = (value: unknown): string => canonicalAnswer(JSON.stringify(value));

function sortedByKey(list: unknown[]): unknown[] {
  return [...list].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
}

function closeEnough(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number")
    return Math.abs(a - b) <= FLOAT_TOLERANCE * Math.max(1, Math.abs(b));
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((v, i) => closeEnough(v, b[i]));
  return key(a) === key(b);
}

export function sameUnder(mode: CompareMode, got: string, want: string): boolean {
  if (mode === "exact") return sameAnswer(got, want);
  const a = parsed(got);
  const b = parsed(want);
  if (mode === "float") {
    if (a === undefined || b === undefined) return sameAnswer(got, want);
    return closeEnough(a, b);
  }
  if (!Array.isArray(a) || !Array.isArray(b)) return sameAnswer(got, want);
  if (mode === "unordered") return key(sortedByKey(a)) === key(sortedByKey(b));
  // unordered-nested: the order of the outer list and of every inner list does not matter.
  const inner = (list: unknown[]) =>
    sortedByKey(list.map((item) => (Array.isArray(item) ? sortedByKey(item) : item)));
  return key(inner(a)) === key(inner(b));
}
