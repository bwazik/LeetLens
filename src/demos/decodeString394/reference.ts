/**
 * The answer 394 should produce, worked out a second way.
 *
 * The gate compares every approach's result against this, so a solution that
 * traces beautifully and decodes wrongly fails. This is a single right-to-left
 * pass over the encoding, which shares no code with either approach.
 */
import { parseInput } from "./input";

export function decode(s: string): string {
  const frames: Array<{ repeat: number; before: string }> = [];
  let text = "";
  let number = 0;
  for (const ch of s) {
    if (ch >= "0" && ch <= "9") {
      number = number * 10 + Number(ch);
    } else if (ch === "[") {
      frames.push({ repeat: number, before: text });
      number = 0;
      text = "";
    } else if (ch === "]") {
      const frame = frames.pop();
      text = (frame?.before ?? "") + text.repeat(frame?.repeat ?? 0);
    } else {
      text += ch;
    }
  }
  return text;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const expected = decode(parseInput(values.s ?? ""));
  return expected === result
    ? null
    : "decoded " + JSON.stringify(result) + ", expected " + JSON.stringify(expected);
}
