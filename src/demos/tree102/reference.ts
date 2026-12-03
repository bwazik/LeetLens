/**
 * The answer 102 should produce, worked out a second way.
 *
 * Builds the tree again from the level-order tokens and walks it breadth first
 * with an index cursor, which is not how the measured approach does it.
 */
import { buildTree, parseTree } from "./input";

export function levelOrder(tokens: Array<number | null>): number[][] {
  const root = buildTree(tokens);
  const levels: number[][] = [];
  if (!root) return levels;
  let frontier = [root];
  while (frontier.length > 0) {
    levels.push(frontier.map((node) => node.value));
    const next: typeof frontier = [];
    for (const node of frontier) {
      if (node.left) next.push(node.left);
      if (node.right) next.push(node.right);
    }
    frontier = next;
  }
  return levels;
}

function render(levels: number[][]): string {
  return "[" + levels.map((level) => "[" + level.join(", ") + "]").join(", ") + "]";
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const expected = render(levelOrder(parseTree(values.tree ?? "")));
  return expected === result
    ? null
    : "drew " + JSON.stringify(result) + ", expected " + JSON.stringify(expected);
}
