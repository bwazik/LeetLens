/**
 * The answers 155 should produce, worked out without a second stack: keep the
 * values in a list, read its end for top(), and take the smallest of them each
 * time min() is asked. Both reads go into the answer list, in call order.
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
    } else if (op === "top") {
      answers.push(items[items.length - 1]);
    } else {
      answers.push(Math.min(...items));
    }
  }
  return answers;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const ops = parseOps(values.ops ?? "");
  const answers = expectedAnswers(ops);
  const expected = "[" + answers.join(", ") + "]";
  // The answer is a list of numbers in call order, so two spellings of the same
  // list ("2 2" and "[2, 2]") are the same answer: compare the numbers, not the
  // punctuation around them.
  const said = (result.match(/-?\d+/g) ?? []).join(",");
  if (said !== answers.join(",")) {
    return (
      "said " +
      result.trim() +
      ", but taking the smallest of everything on the stack says " +
      expected
    );
  }
  return null;
}
