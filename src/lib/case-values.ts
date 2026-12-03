/**
 * Turning one example line into the values a demo field expects.
 *
 * LeetCode writes an example as `nums = [2,7,11,15], target = 9`. A demo field
 * takes a plain string in its own format, `2, 7, 11, 15`. This maps the first
 * onto the second by field name, and says so plainly when it cannot: a case we
 * cannot fill is reported as having no trace, never filled with something else.
 */
import type { DemoSpec } from "./demo";

/** Splits on commas that are not inside brackets or quotes. */
function splitTop(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = "";
  let current = "";
  for (const char of text) {
    if (quote) {
      current += char;
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      current += char;
      continue;
    }
    if (char === "[" || char === "(" || char === "{") depth += 1;
    if (char === "]" || char === ")" || char === "}") depth -= 1;
    if (char === "," && depth === 0) {
      parts.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  if (current.trim()) parts.push(current);
  return parts;
}

/** The demo's own spelling for an example key, when the two differ. */
const ALIASES: Record<string, string> = {
  nums: "numbers",
  numbers: "nums",
  num: "number",
  course: "numCourses",
};

/** `[2,7,11,15]` becomes `2, 7, 11, 15`; `["a","b"]` becomes `a, b`. */
function toFieldValue(raw: string): string {
  const text = raw.trim();
  if (!text.startsWith("[")) return text.replace(/^["'](.*)["']$/, "$1");
  const inner = text.slice(1, -1).trim();
  if (!inner) return "";
  return splitTop(inner)
    .map((item) => item.trim().replace(/^["'](.*)["']$/, "$1"))
    .join(", ");
}

/** Values for every field of the demo, or null when a field has no match. */
export function caseValues(input: string, spec: DemoSpec): Record<string, string> | null {
  const pairs = new Map<string, string>();
  for (const part of splitTop(input)) {
    const match = part.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([\s\S]+)$/);
    if (match) pairs.set(match[1], toFieldValue(match[2]));
  }
  if (pairs.size === 0) return null;

  const values: Record<string, string> = {};
  for (const field of spec.fields) {
    const direct = pairs.get(field.name);
    const alias = ALIASES[field.name] ? pairs.get(ALIASES[field.name]) : undefined;
    const found = direct ?? alias;
    if (found === undefined) return null;
    values[field.name] = found;
  }
  return values;
}
