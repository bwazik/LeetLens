/**
 * The answer 150 should produce, worked out by repeatedly rewriting the token
 * list: find the first operator, replace it and the two numbers before it with
 * their result, and repeat until one number is left. No stack, so it cannot
 * inherit a bug from either approach.
 */
import { parseTokens } from "./input";
import { sameAnswer } from "../../lib/answer";

function applyOp(op: string, left: number, right: number): number {
  if (op === "+") return left + right;
  if (op === "-") return left - right;
  if (op === "*") return left * right;
  return Math.trunc(left / right);
}

export function bruteForce(tokens: string[]): number {
  const work = [...tokens];
  while (work.length > 1) {
    const at = work.findIndex(
      (piece) => piece === "+" || piece === "-" || piece === "*" || piece === "/",
    );
    const op = work[at] ?? "";
    const left = Number(work[at - 2]);
    const right = Number(work[at - 1]);
    work.splice(at - 2, 3, String(applyOp(op, left, right)));
  }
  return Number(work[0]);
}

/** Strips JSON-style brackets, quotes and backslashes so the typed list reads as plain comma text. */
function plainList(raw: string): string {
  return raw.replace(/[[\]"\\]/g, "");
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const expected = String(bruteForce(parseTokens(plainList(values.tokens ?? ""))));
  if (sameAnswer(result, expected)) return null;
  return "said " + result.trim() + ", but the brute force says " + expected;
}
