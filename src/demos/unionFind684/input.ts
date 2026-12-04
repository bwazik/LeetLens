/** Typed input for 684: edges as "a-b" pairs, separated by commas or spaces. */
export const INPUT_EDGES = "1-2, 3-4, 2-3, 5-6, 4-5, 6-1";

/** Caps that keep the sets, and the walk, short enough to watch. */
export const MAX_EDGES = 7;
export const MAX_NODES = 7;

export function parseEdges(raw: string): Array<[number, number]> {
  const parts = raw
    .replace(/[[\]",]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) throw new Error("Type the edges as pairs, like 1-2, 2-3.");
  if (parts.length > MAX_EDGES) {
    throw new Error(
      "That is " + String(parts.length) + " edges; the picture holds " + String(MAX_EDGES) + ".",
    );
  }
  const edges = parts.map((part) => {
    const bits = part.split("-").filter((bit) => bit.length > 0);
    if (bits.length !== 2) throw new Error('"' + part + '" is not an edge; write it as 1-2.');
    const a = Number(bits[0]);
    const b = Number(bits[1]);
    if (!Number.isInteger(a) || !Number.isInteger(b)) {
      throw new Error('"' + part + '" has something in it that is not a node number.');
    }
    if (a < 1 || b < 1 || a > MAX_NODES || b > MAX_NODES) {
      throw new Error("Nodes are 1 to " + String(MAX_NODES) + "; " + part + " is outside that.");
    }
    if (a === b) throw new Error("An edge joins two different nodes; " + part + " joins one.");
    return [a, b] as [number, number];
  });
  const nodes = new Set<number>();
  for (const [a, b] of edges) {
    nodes.add(a);
    nodes.add(b);
  }
  if (nodes.size !== edges.length) {
    throw new Error(
      "These edges name " +
        String(nodes.size) +
        " nodes but there are " +
        String(edges.length) +
        " of them. The input is a tree plus one extra edge, so the edges have to name exactly as many nodes as there are edges; this one names " +
        String(nodes.size) +
        ".",
    );
  }
  return edges;
}

/** An edge as the run reports it: [6,1]. */
export function showEdge(edge: number[]): string {
  return "[" + edge.join(",") + "]";
}

/** A tree on n nodes plus one extra edge, shuffled, so there is one loop to find. */
export function randomValues(random: () => number): Record<string, string> {
  const n = 4 + Math.floor(random() * 3);
  const parent: number[] = [];
  for (let i = 0; i <= n; i += 1) parent.push(i);
  const find = (x: number): number => {
    let at = x;
    while (parent[at] !== at) at = parent[at];
    return at;
  };
  const pairs: Array<[number, number]> = [];
  for (let b = 2; b <= n; b += 1) {
    let a = 1 + Math.floor(random() * (b - 1));
    if (find(a) === find(b)) a = 1 + ((a % (b - 1)) as number);
    parent[find(a)] = find(b);
    pairs.push(random() < 0.5 ? [a, b] : [b, a]);
  }
  let extra: [number, number] = [1, 2];
  for (let tries = 0; tries < 40; tries += 1) {
    const a = 1 + Math.floor(random() * n);
    const b = 1 + Math.floor(random() * n);
    if (a !== b) {
      extra = [a, b];
      break;
    }
  }
  pairs.push(extra);
  for (let i = pairs.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const swap = pairs[i];
    pairs[i] = pairs[j];
    pairs[j] = swap;
  }
  return { edges: pairs.map(([a, b]) => String(a) + "-" + String(b)).join(", ") };
}
