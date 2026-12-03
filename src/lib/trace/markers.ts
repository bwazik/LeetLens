/**
 * markers.ts - where a beat's line comes from.
 *
 * A beat is a `// @step` comment. The statement it belongs to is the last
 * statement that started before it, in the block the marker sits in. Finding
 * that used to be done by counting spaces, which lands on the wrong line for
 * `} else {` and for any statement spread over several lines. This module reads
 * the text as tokens instead: a line either starts a statement or it does not,
 * and a block is a brace depth, not an indentation.
 *
 * It is a scanner, not a parser: it knows the token classes these sources use
 * (strings, comments, braces, punctuation) and nothing about grammar. The gates
 * check its answer against the TypeScript parser on every marker in the repo,
 * so a wrong answer here fails a gate rather than shipping.
 */

export interface StatementScan {
  /** True where the line's first token starts a statement. */
  starts: boolean[];
  /** Block the line belongs to, once its leading closers are consumed. */
  block: number[];
  /** Parent of each block; block 0 is the file. */
  parent: number[];
}

/** Tokens of one line, as text, with strings and comments already removed. */
function tokensOf(
  line: string,
  inBlockComment: boolean,
): { tokens: string[]; inBlockComment: boolean } {
  const tokens: string[] = [];
  let i = 0;
  let block = inBlockComment;
  while (i < line.length) {
    const ch = line[i];
    if (block) {
      const end = line.indexOf("*/", i);
      if (end === -1) return { tokens, inBlockComment: true };
      i = end + 2;
      block = false;
      continue;
    }
    if (ch === "/" && line[i + 1] === "/") break;
    if (ch === "/" && line[i + 1] === "*") {
      block = true;
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch;
      i += 1;
      while (i < line.length && line[i] !== quote) {
        if (line[i] === "\\") i += 1;
        i += 1;
      }
      i += 1;
      tokens.push("__str");
      continue;
    }
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[A-Za-z0-9_$]/.test(ch)) {
      let word = "";
      while (i < line.length && /[A-Za-z0-9_$]/.test(line[i])) {
        word += line[i];
        i += 1;
      }
      tokens.push(word);
      continue;
    }
    const three = line.slice(i, i + 3);
    const two = line.slice(i, i + 2);
    if (["===", "!==", ">>>", "**="].includes(three)) {
      tokens.push(three);
      i += 3;
      continue;
    }
    if (
      ["==", "!=", "<=", ">=", "&&", "||", "??", "=>", "+=", "-=", "*=", "/=", "++", "--"].includes(
        two,
      )
    ) {
      tokens.push(two);
      i += 2;
      continue;
    }
    tokens.push(ch);
    i += 1;
  }
  return { tokens, inBlockComment: block };
}

const OPENS = new Set(["{", "(", "["]);
const CLOSES = new Set(["}", ")", "]"]);
const CONTINUES = new Set([
  "+",
  "-",
  "*",
  "/",
  "%",
  "=",
  "==",
  "===",
  "!=",
  "!==",
  "<",
  ">",
  "<=",
  ">=",
  "&&",
  "||",
  "??",
  "?",
  ":",
  "=>",
  ".",
  ",",
  "(",
  "[",
  "{",
  "+=",
  "-=",
  "*=",
  "/=",
]);
const AFTER_STATEMENT = new Set([";", "{", "}", ")", ":", "else", "do"]);

/**
 * One pass over the source: which lines start a statement, and which block each
 * line sits in. A block is identified, not measured, so two sibling branches at
 * the same depth are different blocks - which is what tells an `else` body apart
 * from the `if` body that ended just above it.
 */
export function scanStatements(lines: string[]): StatementScan {
  const starts: boolean[] = [];
  const block: number[] = [];
  const parent: number[] = [0];
  const stack: number[] = [0];
  let next = 1;
  let inComment = false;
  let previous: string | null = null;
  for (const line of lines) {
    const scan = tokensOf(line, inComment);
    inComment = scan.inBlockComment;
    const tokens = scan.tokens;
    let at = 0;
    while (at < tokens.length && CLOSES.has(tokens[at])) {
      if (stack.length > 1) stack.pop();
      at += 1;
    }
    block.push(stack[stack.length - 1]);
    if (tokens.length === 0) {
      starts.push(false);
      continue;
    }
    const first = tokens[0];
    const continues =
      OPENS.has(first) ||
      CLOSES.has(first) ||
      CONTINUES.has(first) ||
      (previous !== null && !AFTER_STATEMENT.has(previous));
    starts.push(!continues);
    for (; at < tokens.length; at += 1) {
      const token = tokens[at];
      if (OPENS.has(token)) {
        parent.push(stack[stack.length - 1]);
        stack.push(next);
        next += 1;
      } else if (CLOSES.has(token)) {
        if (stack.length > 1) stack.pop();
      }
    }
    previous = tokens[tokens.length - 1];
  }
  return { starts, block, parent };
}

function isAncestorOrSelf(scan: StatementScan, candidate: number, of: number): boolean {
  let id = of;
  while (true) {
    if (id === candidate) return true;
    if (id === 0) return false;
    id = scan.parent[id] ?? 0;
  }
}

/**
 * The line a beat belongs to: the last statement that started before the marker,
 * in the marker's own block or a block that encloses it. A statement in a block
 * the marker has already left (the `if` body above an `else`) does not count.
 */
export function statementBefore(scan: StatementScan, index: number): number {
  const here = scan.block[index] ?? 0;
  for (let j = index - 1; j >= 0; j--) {
    if (scan.starts[j] && isAncestorOrSelf(scan, scan.block[j], here)) return j;
  }
  return -1;
}
