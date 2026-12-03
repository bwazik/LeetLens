/**
 * The answer 851 should produce, worked out a different way: for each person,
 * collect everyone richer with an explicit stack, then take the quietest of them.
 * No memo, no recursion, and no answer carried between people.
 */
import { parseQuiet, parseRicher } from "./input";

export function expectedAnswers(richer: Array<[number, number]>, quiet: number[]): number[] {
  const n = quiet.length;
  const richerThan: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of richer) richerThan[b].push(a);
  return Array.from({ length: n }, (_unused, person) => {
    const seen = new Set<number>([person]);
    const stack = [person];
    let best = person;
    while (stack.length > 0) {
      const here = stack.pop() as number;
      if (quiet[here] < quiet[best]) best = here;
      for (const next of richerThan[here]) {
        if (seen.has(next)) continue;
        seen.add(next);
        stack.push(next);
      }
    }
    return best;
  });
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const quiet = parseQuiet(values.quiet ?? "");
  const richer = parseRicher(values.richer ?? "", quiet.length);
  const expected = "[" + expectedAnswers(richer, quiet).join(", ") + "]";
  const said = result.trim().replace(/\s+/g, " ");
  if (said !== expected) {
    return "said " + said + ", but collecting everyone richer says " + expected;
  }
  return null;
}
