/**
 * bounds.ts - what the constraints say the inputs may be, and inputs that obey them.
 *
 * B3 compares a solution against an independent answer on random inputs. Those inputs
 * used to be small and unconstrained, so a correct binary search was fed an unsorted
 * array and called wrong. This file reads the constraint lines a person can read:
 * numeric bounds, "sorted in ascending order", "distinct", and a charset. Anything
 * else is kept as an unaccounted line, and a disagreement beside one of those is
 * skipped rather than failed: the check cannot claim to have tested a domain it does
 * not know.
 *
 * Nothing here is inferred from the model, and nothing widens the domain: properties
 * mined from the examples only narrow it, so they can weaken the check but never
 * fail a correct solution.
 */

export interface Bound {
  min: number;
  max: number;
}

export interface Domain {
  /** Length bounds for an array or string parameter, by name. */
  lengths: Record<string, Bound>;
  /** Value bounds for the elements of a parameter, by name (LeetCode writes nums[i]). */
  values: Record<string, Bound>;
  /** A bound on the bare name ("1 <= n <= 10^4"): a length for an array, a range for a number. */
  bare: Record<string, Bound>;
  sorted: boolean;
  unique: boolean;
  /** The characters a string parameter may hold, when the constraints name them. */
  charset: string[] | null;
  /** Constraint lines nothing here understood, kept word for word. */
  unaccounted: string[];
}

const EMPTY: Domain = {
  lengths: {},
  values: {},
  bare: {},
  sorted: false,
  unique: false,
  charset: null,
  unaccounted: [],
};

/** "10^4" or "10000" or "-10^4", as a number. Null when it is neither. */
export function numberIn(text: string): number | null {
  const trimmed = text.trim();
  const sign = trimmed.startsWith("-") ? -1 : 1;
  const body = trimmed.replace(/^[+-]/, "");
  const power = /^(\d+)\s*\^\s*(\d+)$/.exec(body);
  if (power) return sign * Number(power[1]) ** Number(power[2]);
  return /^\d+$/.test(body) ? sign * Number(body) : null;
}

/** "n == height.length": a length alias, not a restriction, so it is accounted and ignored. */
const ALIAS_LINE = /^([A-Za-z_$][\w$]*)\s*==\s*([A-Za-z_$][\w$]*)\.length$/;
const BARE_LINE = /^(-?[\d^]+)\s*<=\s*([A-Za-z_$][\w$]*)\s*<=\s*(-?[\d^]+)$/;
const LENGTH_LINE = /^(-?[\d^]+)\s*<=\s*([A-Za-z_$][\w$]*)\.length\s*<=\s*(-?[\d^]+)$/;
const VALUE_LINE = /^(-?[\d^]+)\s*<=\s*([A-Za-z_$][\w$]*)\[i\]\s*<=\s*(-?[\d^]+)$/;
const SORTED_LINE = /\bsorted in (ascending|non-decreasing) order\b/i;
const UNIQUE_LINE = /\b(all the elements of .* are distinct|distinct|unique)\b/i;
const CHARSET_LINE =
  /\b(lowercase English letters|uppercase English letters|English letters|digits)\b/i;
const QUOTED = /'([^']+)'/g;

/** The domain the constraint lines describe, and the lines they do not. */
export function parseBounds(constraints: readonly string[]): Domain {
  const domain: Domain = { ...EMPTY, lengths: {}, values: {}, bare: {} };
  for (const raw of constraints) {
    const line = raw.trim();
    if (line === "") continue;
    const length = LENGTH_LINE.exec(line);
    if (length) {
      const min = numberIn(length[1] ?? "");
      const max = numberIn(length[3] ?? "");
      if (min !== null && max !== null && length[2]) {
        domain.lengths[length[2]] = { min, max };
        continue;
      }
    }
    const value = VALUE_LINE.exec(line);
    if (value) {
      const min = numberIn(value[1] ?? "");
      const max = numberIn(value[3] ?? "");
      if (min !== null && max !== null && value[2]) {
        domain.values[value[2]] = { min, max };
        continue;
      }
    }
    if (ALIAS_LINE.test(line)) continue;
    const bare = BARE_LINE.exec(line);
    if (bare) {
      const min = numberIn(bare[1] ?? "");
      const max = numberIn(bare[3] ?? "");
      if (min !== null && max !== null && bare[2]) {
        domain.bare[bare[2]] = { min, max };
        continue;
      }
    }
    if (SORTED_LINE.test(line)) {
      domain.sorted = true;
      continue;
    }
    if (UNIQUE_LINE.test(line)) {
      domain.unique = true;
      continue;
    }
    const chars = [...line.matchAll(QUOTED)].flatMap((m) => [...(m[1] ?? "")]);
    if (chars.length > 0) {
      domain.charset = chars;
      continue;
    }
    if (CHARSET_LINE.test(line)) {
      domain.charset = /lowercase English letters/.test(line)
        ? "abcdefghijklmnopqrstuvwxyz".split("")
        : /uppercase English letters/.test(line)
          ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")
          : /English letters/.test(line)
            ? "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")
            : "0123456789".split("");
      continue;
    }
    domain.unaccounted.push(line);
  }
  return domain;
}

/** Narrow a domain by what the examples show: only ever a smaller domain, never a wider one. */
export function narrowByExamples(
  domain: Domain,
  examples: { args: Record<string, unknown> }[],
): Domain {
  const narrowed: Domain = {
    ...domain,
    lengths: { ...domain.lengths },
    values: { ...domain.values },
    bare: { ...domain.bare },
  };
  for (const example of examples) {
    for (const [name, value] of Object.entries(example.args)) {
      if (Array.isArray(value) || typeof value === "string") {
        const at = narrowed.lengths[name];
        const max = value.length;
        narrowed.lengths[name] = at
          ? { min: Math.min(at.min, max), max: Math.min(at.max, max) }
          : { min: 1, max };
      }
    }
  }
  return narrowed;
}

const pick = (n: number, random: () => number): number => Math.floor(random() * Math.max(1, n));

/**
 * The largest input this generator makes. The constraints allow arrays of 10^4, but a
 * differential check runs the code many times, so it samples the small end of the
 * domain: the bound says what is legal, this says what is cheap.
 */
export const SAMPLE_MAX = 8;

/** A value of one LeetCode type inside the domain, as the text a field holds. */
export function sampleText(
  type: string,
  name: string,
  domain: Domain,
  random: () => number,
  size?: number,
): string {
  const bound = (b: Bound | undefined, fallback: Bound): Bound => b ?? fallback;
  const chars = domain.charset ?? "abcdefghijklmnopqrstuvwxyz".split("");
  const scalar = (t: string, at: string): unknown => {
    if (t === "integer" || t === "long" || t === "double") {
      const b = bound(domain.values[at] ?? domain.bare[at], { min: 0, max: 9 });
      const span = b.max - b.min + 1;
      return b.min + pick(span, random);
    }
    if (t === "boolean") return random() < 0.5;
    if (t === "string" || t === "character") {
      const b = bound(domain.lengths[at] ?? domain.bare[at], { min: 1, max: SAMPLE_MAX });
      const length =
        size ?? Math.max(b.min, Math.min(SAMPLE_MAX, b.min + pick(b.max - b.min + 1, random)));
      const out = Array.from({ length }, () => chars[pick(chars.length, random)] ?? "a").join("");
      return t === "character" ? (out[0] ?? "a") : out;
    }
    throw new Error("no sample for the type " + t);
  };
  if (!type.endsWith("[]")) return JSON.stringify(scalar(type, name));
  const inner = type.slice(0, -2);
  const b = bound(domain.lengths[name] ?? domain.bare[name], { min: 2, max: SAMPLE_MAX });
  const length =
    size ?? Math.max(b.min, Math.min(SAMPLE_MAX, b.min + pick(b.max - b.min + 1, random)));
  const items: unknown[] = [];
  for (let i = 0; i < length; i += 1) {
    if (domain.unique) {
      let candidate = scalar(inner, name);
      for (let tries = 0; tries < 8 && items.includes(candidate); tries += 1)
        candidate = scalar(inner, name);
      if (items.includes(candidate)) continue;
      items.push(candidate);
    } else items.push(scalar(inner, name));
  }
  if (domain.sorted)
    items.sort((a, b2) => (Number(a) < Number(b2) ? -1 : Number(a) > Number(b2) ? 1 : 0));
  return JSON.stringify(items);
}

export interface Param {
  name: string;
  type: string;
}

/**
 * One input for the whole signature. When the first parameter is an array and a later
 * one is a number, that number is taken from inside the array about half the time:
 * a target outside the array is a case the examples already cover.
 */
export function sampleValues(
  params: readonly Param[],
  domain: Domain,
  random: () => number,
  size?: number,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const param of params)
    out[param.name] = sampleText(param.type, param.name, domain, random, size);
  const first = params[0];
  if (!first || !first.type.endsWith("[]")) return out;
  const host = out[first.name];
  if (host === undefined) return out;
  let items: unknown;
  try {
    items = JSON.parse(host);
  } catch {
    return out;
  }
  if (!Array.isArray(items) || items.length === 0) return out;
  for (const param of params.slice(1)) {
    if (param.type !== "integer" && param.type !== "long") continue;
    if (random() < 0.5) out[param.name] = JSON.stringify(items[pick(items.length, random)]);
  }
  return out;
}

export interface PickedInput {
  values: Record<string, string>;
  /** The candidate size that was chosen. */
  size: number;
  /** The beats that size produced. */
  steps: number;
  /** True when no candidate reached the target: the walk-through is short, not padded. */
  short: boolean;
}

/** The preferred number of beats. The floor is 3; 5 is what a viewer can follow. */
export const PREFERRED_BEATS = 5;
/** The candidate input sizes, tried in this order. */
export const PICK_SIZES = [8, 16, 32] as const;

/**
 * Choose the default input: the first candidate size whose walk reaches the preferred
 * beat count, and when none does, the best one, flagged `short` rather than padded with
 * a beat that shows nothing new (B6 rejects those, and padding to reach a number is
 * what the 4 to 5 loop was).
 *
 * `steps` runs the walk for a set of values and returns its beat count; a candidate
 * that throws is skipped. A tie on beats goes to the size nearest the example's own
 * input, so the default input stays close to what the problem shows.
 */
export function pickInput(
  params: readonly Param[],
  domain: Domain,
  steps: (values: Record<string, string>) => number,
  random: () => number,
  exampleSize: number = PICK_SIZES[0],
): PickedInput {
  let best: PickedInput | null = null;
  for (const size of PICK_SIZES) {
    const values = sampleValues(params, domain, random, size);
    let count: number;
    try {
      count = steps(values);
    } catch {
      continue;
    }
    if (count >= PREFERRED_BEATS) return { values, size, steps: count, short: false };
    const better =
      best === null ||
      count > best.steps ||
      (count === best.steps && Math.abs(size - exampleSize) < Math.abs(best.size - exampleSize));
    if (better) best = { values, size, steps: count, short: true };
  }
  return best ?? { values: {}, size: 0, steps: 0, short: true };
}
