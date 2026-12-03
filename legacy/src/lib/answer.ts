/**
 * One way to compare two answers written as text.
 *
 * A solution's result reaches a gate as text, and the same answer has several
 * honest spellings: `[1, 2]`, `[1,2]`, `["o","l"]`, or what JavaScript's own
 * String() gives for an array, `o,l`. Comparing raw strings fails a correct
 * solution over spelling. Comparing through `canonicalAnswer` fails it only when
 * the values differ.
 *
 * The rules:
 * - Text that parses as JSON is compared as the value it holds. Arrays and objects
 *   compare element by element (object keys in any order), and every scalar compares
 *   as its text, so `3` and `"3"` are the same answer and `3` and `4` are not.
 * - A flat bracketed list with unquoted items, `[o, l]`, reads as the list of those words.
 * - Text that does not parse is trimmed and compared as it is.
 * - When one side is a list and the other is a bare comma-joined list (what String()
 *   writes), the list is written the bare way and compared.
 *
 * Wrong answers still differ: another element, another order, another length, a
 * different true/false all fail.
 */

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

/** `[o, l, l]`: a flat list in brackets whose items are not quoted, as formatList writes strings. */
function looseList(text: string): Json[] | null {
  const t = text.trim();
  if (!t.startsWith("[") || !t.endsWith("]")) return null;
  const inner = t.slice(1, -1);
  if (/[[\]{}]/.test(inner)) return null;
  if (inner.trim() === "") return [];
  return inner.split(",").map((item) => item.trim().replace(/^(["'])(.*)\1$/, "$2"));
}

function parse(text: string): { ok: true; value: Json } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text.trim()) as Json };
  } catch {
    const loose = looseList(text);
    return loose ? { ok: true, value: loose } : { ok: false };
  }
}

function scalarText(value: null | boolean | number | string): string {
  return String(value);
}

function canon(value: Json): string {
  if (Array.isArray(value)) return "[" + value.map(canon).join(",") + "]";
  if (value !== null && typeof value === "object") {
    return (
      "{" +
      Object.keys(value)
        .sort()
        .map((key) => JSON.stringify(key) + ":" + canon(value[key] as Json))
        .join(",") +
      "}"
    );
  }
  return JSON.stringify(scalarText(value));
}

/** The bare form JavaScript's String() gives a list: items joined by commas, nesting flattened. */
function bare(value: Json): string {
  if (Array.isArray(value)) return value.map(bare).join(",");
  if (value !== null && typeof value === "object") return JSON.stringify(canon(value));
  return scalarText(value);
}

function bareText(text: string): string {
  return text
    .trim()
    .split(",")
    .map((part) => part.trim())
    .join(",");
}

/** The answer in one shape, for comparing and for printing in a message. */
export function canonicalAnswer(text: string): string {
  const parsed = parse(text);
  return parsed.ok ? canon(parsed.value) : JSON.stringify(text.trim());
}

export function sameAnswer(a: string, b: string): boolean {
  if (canonicalAnswer(a) === canonicalAnswer(b)) return true;
  const left = parse(a);
  const right = parse(b);
  if (left.ok && Array.isArray(left.value) && !right.ok) return bare(left.value) === bareText(b);
  if (right.ok && Array.isArray(right.value) && !left.ok) return bare(right.value) === bareText(a);
  return false;
}

/** An answer as a message should show it: lists and objects as compact JSON, anything else as text. */
export function showAnswer(text: string): string {
  const parsed = parse(text);
  if (parsed.ok && typeof parsed.value === "object" && parsed.value !== null) {
    return JSON.stringify(parsed.value);
  }
  return text.trim();
}
