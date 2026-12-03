/**
 * A small JavaScript tokenizer for the solution view. The demos' sources are
 * plain JavaScript, so this is the one language it knows; it only colours, it
 * never changes the text.
 */
export type TokenKind = "keyword" | "type" | "function" | "variable" | "string" | "comment" | "number" | "plain";
export interface Token {
  kind: TokenKind;
  text: string;
}

const KEYWORDS = new Set([
  "function", "const", "let", "var", "return", "if", "else", "while", "for", "do", "break", "continue",
  "new", "class", "of", "in", "typeof", "true", "false", "null", "undefined", "switch", "case", "default",
  "throw", "try", "catch", "this",
]);
const TYPES = new Set(["Map", "Set", "Array", "Number", "Math", "Object", "String", "Infinity"]);

const RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g;

export function tokenize(source: string): Token[] {
  const out: Token[] = [];
  let last = 0;
  for (const m of source.matchAll(RE)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ kind: "plain", text: source.slice(last, at) });
    const text = m[0];
    let kind: TokenKind = "plain";
    if (m[1]) kind = "comment";
    else if (m[2]) kind = "string";
    else if (m[3]) kind = "number";
    else if (KEYWORDS.has(text)) kind = "keyword";
    else if (TYPES.has(text)) kind = "type";
    else if (source[at + text.length] === "(") kind = "function";
    else kind = "variable";
    out.push({ kind, text });
    last = at + text.length;
  }
  if (last < source.length) out.push({ kind: "plain", text: source.slice(last) });
  return out;
}

/** The demos mark their trace beats with `// @step` lines; the reader does not need them. */
export function displaySource(source: string): string {
  return source
    .split("\n")
    .filter((line) => !/^\s*\/\/\s*@step\b/.test(line))
    .join("\n");
}
