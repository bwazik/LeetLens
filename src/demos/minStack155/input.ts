/** Typed input for 155: the calls made on the stack, in order. */
export const INPUT_OPS = "push 5, push 3, push 7, min, pop, min";

/** Caps that keep a typed run drawable. */
export const MAX_OPS = 14;
export const MAX_VALUE = 999;

/**
 * "push 5, min, pop" -> the calls. `push` needs a whole number after it; `pop` and
 * `min` take nothing.
 */
export function parseOps(raw: string): string[] {
  const parts = raw
    .replace(/[[\]]/g, " ")
    .split(",")
    .map((part) => part.trim().replace(/\s+/g, " "))
    .filter((part) => part.length > 0);
  if (parts.length === 0) throw new Error("Type the calls, like push 5, min, pop.");
  if (parts.length > MAX_OPS) {
    throw new Error(
      "That is " + String(parts.length) + " calls; the limit is " + String(MAX_OPS) + ".",
    );
  }
  const ops = parts.map((part) => {
    if (part === "pop" || part === "min" || part === "top") return part;
    const match = part.match(/^push\s+(-?\d+)$/);
    if (!match) {
      throw new Error('"' + part + '" is not a call: write push 5, pop, top, or min.');
    }
    const value = Number(match[1]);
    if (Math.abs(value) > MAX_VALUE) {
      throw new Error(
        "Keep pushed values between -" + String(MAX_VALUE) + " and " + String(MAX_VALUE) + ".",
      );
    }
    return "push " + String(value);
  });
  // The problem only calls pop and min on a stack that has a value in it.
  let depth = 0;
  ops.forEach((op, index) => {
    if (op.startsWith("push")) depth += 1;
    else if (depth === 0) {
      throw new Error(
        "Call " +
          String(index + 1) +
          " is " +
          op +
          " on an empty stack; the problem only calls it when a value is there.",
      );
    } else if (op === "pop") depth -= 1;
  });
  return ops;
}

/** A run with a few pushes, a couple of minimums and one pop. */
export function randomValues(random: () => number): Record<string, string> {
  const ops: string[] = [];
  const pushes = 3 + Math.floor(random() * 3);
  for (let i = 0; i < pushes; i += 1) {
    ops.push("push " + String(Math.floor(random() * 20) - 5));
    if (random() < 0.4) ops.push("min");
  }
  if (random() < 0.5) ops.push("top");
  ops.push("pop");
  ops.push("min");
  return { ops: ops.join(", ") };
}
