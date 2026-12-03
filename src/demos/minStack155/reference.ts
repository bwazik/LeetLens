/**
 * The answers 155 should produce, worked out without a second stack: keep the
 * values in a list and take the smallest of them each time min() is asked.
 */
import { parseOps } from "./input";

export function expectedAnswers(ops: string[]): number[] {
  const items: number[] = [];
  const answers: number[] = [];
  for (const op of ops) {
    if (op.startsWith("push")) {
      items.push(Number(op.split(" ")[1]));
    } else if (op === "pop") {
      items.pop();
    } else {
      answers.push(Math.min(...items));
    }
  }
  return answers;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const ops = parseOps(values.ops ?? "");
  const expected = "[" + expectedAnswers(ops).join(", ") + "]";
  const said = result.trim().replace(/\s+/g, " ");
  if (said !== expected) {
    return "said " + said + ", but taking the smallest of everything on the stack says " + expected;
  }
  return null;
}
