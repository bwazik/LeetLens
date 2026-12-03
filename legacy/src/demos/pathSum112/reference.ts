/**
 * The answer 112 should produce, worked out a different way: every root-to-leaf
 * sum is collected with an explicit stack, no recursion at all, and the answer is
 * whether the target is one of them.
 */
import { parseTarget, parseTree } from "./input";

export function allPathSums(values: Array<number | null>): number[] {
  const sums: number[] = [];
  const stack: Array<[number, number]> = [[0, 0]];
  while (stack.length > 0) {
    const [index, running] = stack.pop() as [number, number];
    const value = values[index];
    if (value === null || value === undefined) continue;
    const total = running + value;
    const left = 2 * index + 1;
    const right = 2 * index + 2;
    const hasLeft = left < values.length && values[left] !== null;
    const hasRight = right < values.length && values[right] !== null;
    if (!hasLeft && !hasRight) {
      sums.push(total);
      continue;
    }
    if (hasLeft) stack.push([left, total]);
    if (hasRight) stack.push([right, total]);
  }
  return sums;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const tree = parseTree(values.tree ?? "");
  const target = parseTarget(values.target ?? "");
  const expected = allPathSums(tree).includes(target) ? "true" : "false";
  const said = result.trim();
  if (said !== expected) {
    return "said " + said + ", but the root-to-leaf sums say " + expected;
  }
  return null;
}
