/** Typed input for 394: the encoded string, and the caps that keep it drawable. */
export const INPUT = "2[abc]3[cd]ef";

/** Caps that keep a typed input drawable. Hit one and you get a message, not a
 *  frozen tab: the decoded string can grow quadratically with nested repeats. */
export const MAX_INPUT = 40;
export const MAX_STEPS = 60;
export const MAX_REPEAT = 1000;
export const MAX_OUTPUT = 400;

/** How long the decoded string would be, worked out from the encoding alone. */
function outputLength(s: string): number {
  const stack: Array<{ repeat: number; before: number }> = [];
  let length = 0;
  let number = 0;
  for (const ch of s) {
    if (ch >= "0" && ch <= "9") {
      number = number * 10 + Number(ch);
    } else if (ch === "[") {
      stack.push({ repeat: number, before: length });
      number = 0;
      length = 0;
    } else if (ch === "]") {
      const frame = stack.pop();
      length = (frame?.before ?? 0) + (frame?.repeat ?? 0) * length;
    } else {
      length += 1;
    }
  }
  return length;
}

/** Validate a typed input before running it, with a message a person can act on. */
export function parseInput(raw: string): string {
  const s = raw.trim();
  if (s.length === 0) throw new Error("Type a string like 2[abc]3[cd]ef.");
  if (s.length > MAX_INPUT) {
    throw new Error(
      "That is " + String(s.length) + " characters; the limit is " + String(MAX_INPUT) + ".",
    );
  }
  for (const ch of s) {
    if (!/[a-z0-9[\]]/.test(ch)) {
      throw new Error('"' + ch + '" is not allowed: use lowercase letters, digits and brackets.');
    }
  }
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "[") {
      depth++;
    } else if (ch === "]") {
      depth--;
      if (depth < 0) throw new Error("There is a closing bracket with no opening one.");
    } else if (
      ch >= "0" &&
      ch <= "9" &&
      !(s[i + 1] >= "0" && s[i + 1] <= "9") &&
      s[i + 1] !== "["
    ) {
      throw new Error('A repeat count has to be followed by "[".');
    }
  }
  if (depth !== 0) throw new Error("A bracket is never closed.");
  for (const digits of s.match(/[0-9]+/g) ?? []) {
    if (Number(digits) > MAX_REPEAT) {
      throw new Error(
        "A repeat count of " +
          String(Number(digits)) +
          " is too large; the limit is " +
          String(MAX_REPEAT) +
          ".",
      );
    }
  }
  const length = outputLength(s);
  if (length > MAX_OUTPUT) {
    throw new Error(
      "The decoded string would be " +
        String(length) +
        " characters; the limit is " +
        String(MAX_OUTPUT) +
        ".",
    );
  }
  return s;
}

/**
 * A valid random encoding, inside the caps above: short, letters and small
 * repeats, decoded length well under the limit. The differential gate feeds
 * these through both approaches.
 */
export function randomValues(random: () => number): Record<string, string> {
  const letters = "abcdef";
  const pick = (n: number) => Math.floor(random() * n);
  let out = "";
  const pieces = 2 + pick(4);
  for (let i = 0; i < pieces; i += 1) {
    if (random() < 0.5) {
      out += String(1 + pick(12)) + "[" + letters[pick(letters.length)] + "]";
    } else {
      out += letters[pick(letters.length)];
    }
  }
  return { s: out };
}
