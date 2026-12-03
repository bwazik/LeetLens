/** Typed input for 150: a comma-separated list of tokens, each a whole number or one of + - * /. */
export const INPUT_TOKENS = "2, 1, +, 3, *";

/** Twenty tokens is the most the row can show, so longer lists are refused. */
export const MAX_TOKENS = 20;

/** Operands are kept within plus or minus 200, the range the problem allows. */
const LIMIT = 200;

const OPERATORS: readonly string[] = ["+", "-", "*", "/"];

const INTEGER_TEXT = /^-?\d+$/;

function splitList(raw: string): string[] {
  const trimmed = raw.trim();
  const text =
    trimmed.startsWith("[") && trimmed.endsWith("]") ? trimmed.slice(1, -1).trim() : trimmed;
  if (text.length === 0) throw new Error("Type at least one token, such as 2, 1, +.");
  const pieces = text.split(",").map((piece) =>
    piece
      .trim()
      .replace(/^"(.*)"$/, "$1")
      .trim(),
  );
  if (pieces.some((piece) => piece.length === 0)) {
    throw new Error("There is an empty token between two commas.");
  }
  return pieces;
}

/** Splits a comma list of whole numbers into real numbers, each within plus or minus 200. */
export function parseNumbers(raw: string): number[] {
  return splitList(raw).map((piece) => {
    if (!INTEGER_TEXT.test(piece)) throw new Error('"' + piece + '" is not a whole number.');
    const value = Number(piece);
    if (Math.abs(value) > LIMIT) {
      throw new Error('"' + piece + '" is outside the range of minus 200 to 200.');
    }
    return value;
  });
}

/**
 * Splits the typed list into tokens and checks that it is a sensible reverse
 * Polish expression: every operator has two values before it, no division by
 * zero, and exactly one value is left at the end.
 */
export function parseTokens(raw: string): string[] {
  const pieces = splitList(raw);
  if (pieces.length > MAX_TOKENS) {
    throw new Error(
      "That is more than " + String(MAX_TOKENS) + " tokens; the row cannot show that many.",
    );
  }
  let depth = 0;
  const stack: number[] = [];
  for (const piece of pieces) {
    if (OPERATORS.includes(piece)) {
      if (depth < 2) throw new Error("The operator " + piece + " needs two numbers before it.");
      const right = stack.pop() ?? 0;
      const left = stack.pop() ?? 0;
      if (piece === "/" && right === 0) throw new Error("A division by zero cannot be evaluated.");
      let result = 0;
      if (piece === "+") result = left + right;
      if (piece === "-") result = left - right;
      if (piece === "*") result = left * right;
      if (piece === "/") result = Math.trunc(left / right);
      stack.push(result);
      depth -= 1;
    } else {
      if (!INTEGER_TEXT.test(piece)) {
        throw new Error('"' + piece + '" is neither a whole number nor one of + - * /.');
      }
      const value = Number(piece);
      if (Math.abs(value) > LIMIT) {
        throw new Error('"' + piece + '" is outside the range of minus 200 to 200.');
      }
      stack.push(value);
      depth += 1;
    }
  }
  if (depth !== 1) {
    throw new Error(
      "The expression leaves " + String(depth) + " values; it must leave exactly one.",
    );
  }
  return pieces;
}

function isValid(raw: string): boolean {
  try {
    parseTokens(raw);
    return true;
  } catch {
    return false;
  }
}

/**
 * Small valid expressions: 2 to 5 operands from a pool that includes zeros,
 * repeats, negatives and the edge values, joined by operators placed so the stack
 * never runs short. Anything the parser refuses (such as a division by zero) is
 * thrown away and drawn again.
 */
export function randomValues(random: () => number): Record<string, string> {
  const pool = [0, 1, -1, 2, 3, 7, -5, 10, 200, -200];
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const operands = 2 + Math.floor(random() * 4);
    const tokens: string[] = [];
    let pushed = 0;
    let done = 0;
    while (pushed < operands || done < operands - 1) {
      const depth = pushed - done;
      const canPush = pushed < operands;
      const canOp = depth >= 2 && done < operands - 1;
      if (canPush && (!canOp || random() < 0.6)) {
        tokens.push(String(pool[Math.floor(random() * pool.length)]));
        pushed += 1;
      } else {
        tokens.push(OPERATORS[Math.floor(random() * OPERATORS.length)]);
        done += 1;
      }
    }
    const raw = tokens.join(", ");
    if (isValid(raw)) return { tokens: raw };
  }
  return { tokens: INPUT_TOKENS };
}
