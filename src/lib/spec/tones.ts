/**
 * tones.ts - the named tone rules, and the compiler-owned context that carries them.
 *
 * Legacy views read tones and clamped indexes from `run.context`, which injects
 * its keys into the source's scope. The spec path keeps that channel and makes it
 * compiler-owned: the keys are `__`-prefixed functions defined here, the
 * compiler writes the watch entries that call them, and the model never writes a
 * tone string or a context key. A rule returns `Tone[]`, so a typo does not
 * compile. The set of rules grows one at a time, each with a unit test.
 */
import type { Tone } from "../plan";
import type { ToneRule } from "./schema";

/** Digits, brackets and letters, for a row of characters. Anything else is neutral. */
export function charClass(cells: unknown): Tone[] {
  if (!Array.isArray(cells)) return [];
  return cells.map((c): Tone => {
    if (typeof c !== "string" || c.length === 0) return "" as Tone;
    if (c >= "0" && c <= "9") return "digit";
    if (c === "[" || c === "]") return "bracket";
    return "letter";
  });
}

/** An answer row that is still zero stays faint: no result has been written there yet. */
export function zeroOut(cells: unknown): Tone[] {
  if (!Array.isArray(cells)) return [];
  return cells.map((c): Tone => (c === 0 ? "out" : ("" as Tone)));
}

/**
 * Pointers are not clamped by default: -1 and `length` are deliberate "hidden
 * this beat" values. With `clamp: true` an out-of-range index is drawn on the
 * nearest cell. Anything that is not a number passes through.
 */
export function clampIndex(index: unknown, length: unknown): unknown {
  if (typeof index !== "number" || typeof length !== "number" || length < 1) return index;
  return Math.max(0, Math.min(index, length - 1));
}

/** Rule name to the context key that holds its function. */
export const TONE_KEYS: Record<ToneRule, string> = {
  "char-class": "__toneCharClass",
  "zero-out": "__toneZeroOut",
};
/** The colour key a rule needs shown beside the drawing. A rule with no entry draws nothing that needs explaining. */
export const LEGENDS: Partial<Record<ToneRule, Array<{ label: string; tone: string }>>> = {
  "char-class": [
    { label: "digit", tone: "digit" },
    { label: "bracket", tone: "bracket" },
    { label: "letter", tone: "letter" },
  ],
};

/** The legend for a set of rules, each entry once, in rule order. */
export function legendFor(
  rules: Iterable<ToneRule | undefined>,
): Array<{ label: string; tone: string }> {
  const out: Array<{ label: string; tone: string }> = [];
  for (const rule of new Set(rules))
    for (const entry of (rule && LEGENDS[rule]) || [])
      if (!out.some((e) => e.tone === entry.tone)) out.push(entry);
  return out;
}

export const CLAMP_KEY = "__clamp";

/** Every function the compiler may put in `context`. */
export const CONTEXT_FUNCTIONS: Record<string, (...args: never[]) => unknown> = {
  __toneCharClass: charClass,
  __toneZeroOut: zeroOut,
  [CLAMP_KEY]: clampIndex as (...args: never[]) => unknown,
};

/** The context for a run: only the functions its watch entries call. */
export function contextFor(keys: Iterable<string>): Record<string, unknown> {
  const context: Record<string, unknown> = {};
  for (const key of keys) {
    const fn = CONTEXT_FUNCTIONS[key];
    if (!fn) throw new Error("no compiler-owned context function named " + key);
    context[key] = fn;
  }
  return context;
}
