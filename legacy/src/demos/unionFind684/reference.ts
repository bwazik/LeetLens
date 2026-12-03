/**
 * The answer 684 should produce, worked out a different way: the loop is an edge
 * whose removal leaves no cycle at all, and of the edges that do that, the last
 * one in the input is the one the walk reaches first. No union-find anywhere.
 */
import { parseEdges } from "./input";

/** True when the edges, as given, hold no cycle: a plain depth-first search. */
function acyclic(edges: Array<[number, number]>, nodes: number): boolean {
  const seen = new Array<number>(nodes + 1).fill(0);
  const next: number[][] = [];
  for (let i = 0; i <= nodes; i += 1) next.push([]);
  for (const [a, b] of edges) {
    next[a].push(b);
    next[b].push(a);
  }
  const walk = (at: number, from: number): boolean => {
    seen[at] = 1;
    for (const to of next[at]) {
      if (to === from) continue;
      if (seen[to] === 1) return false;
      if (seen[to] === 0 && !walk(to, at)) return false;
    }
    return true;
  };
  for (let node = 1; node <= nodes; node += 1) {
    if (seen[node] === 0 && !walk(node, 0)) return false;
  }
  return true;
}

export function expectedEdge(edges: Array<[number, number]>): number[] {
  const nodes = edges.length;
  let answer = edges[edges.length - 1];
  for (let k = 0; k < edges.length; k += 1) {
    const without = edges.filter((_, index) => index !== k);
    if (acyclic(without, nodes)) answer = edges[k];
  }
  return answer;
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const edges = parseEdges(values.edges ?? "");
  const expected = "[" + expectedEdge(edges).join(",") + "]";
  const said = result.replace(/\s+/g, "");
  if (said !== expected) return "said " + said + ", but the loop-free answer is " + expected;
  return null;
}
