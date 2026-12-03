/**
 * The call tree, and what has happened to each node so far.
 *
 * The tree is fixed by `n` alone: every call `fib(k)` with k >= 2 asks for
 * `fib(k-1)` and `fib(k-2)`, so the whole shape can be drawn before the walk
 * starts. The walk is replayed once here to learn, per node, which call number
 * enters it, which call number returns from it, and whether the memo answered it.
 * `statusAt` then reads that off for any beat, given the beat's own call count
 * and the argument it is standing in.
 */
export interface CallTree {
  /** The argument of each call, in the tree's own index order. */
  values: number[];
  left: number[];
  right: number[];
  root: number;
  /** Per node: the call number that enters it, and the one that returns from it. */
  entered: number[];
  returned: number[];
  /** Per node: the memo already had the answer, so no call was really made. */
  skipped: boolean[];
  calls: number;
  statusAt: (calls: number, k: number) => string[];
  /** The frames live at this beat, oldest first, so the last one is on top. */
  stackAt: (calls: number, k: number, beat: string) => string[];
  /** Where the call at the top of that stack goes back to. */
  callerOf: (calls: number, k: number, beat: string) => string;
  /** What the frame it goes back to is still waiting for, or "nothing". */
  needsOf: (calls: number, k: number, beat: string) => string;
}

export function buildCalls(n: number): CallTree {
  const values: number[] = [];
  const left: number[] = [];
  const right: number[] = [];
  const parent: number[] = [];

  const make = (k: number, from: number): number => {
    const id = values.length;
    values.push(k);
    left.push(-1);
    right.push(-1);
    parent.push(from);
    if (k >= 2) {
      left[id] = make(k - 1, id);
      right[id] = make(k - 2, id);
    }
    return id;
  };

  const root = make(n, -1);
  const entered: number[] = new Array<number>(values.length).fill(0);
  const returned: number[] = new Array<number>(values.length).fill(0);
  const skipped: boolean[] = new Array<boolean>(values.length).fill(false);

  const memo = new Map<number, number>();
  let calls = 0;

  const go = (id: number): number => {
    calls += 1;
    entered[id] = calls;
    const k = values[id];
    if (memo.has(k)) {
      skipped[id] = true;
      returned[id] = calls;
      return memo.get(k) as number;
    }
    let value = k;
    if (k >= 2) value = go(left[id]) + go(right[id]);
    memo.set(k, value);
    returned[id] = calls;
    return value;
  };

  go(root);

  const statusAt = (at: number, k: number): string[] =>
    values.map((value, id) => {
      // A node the walk never enters keeps its zero, and no call number is zero:
      // that is the subtree the memo took away, and it stays faint.
      if (entered[id] === 0) return "unvisited";
      if (returned[id] < at) return skipped[id] ? "pruned" : "visited";
      if (returned[id] === at) {
        if (skipped[id]) return "pruned";
        return value === k ? "current" : "visited";
      }
      return "unvisited";
    });

  /** Which node this beat is standing in, or -1 when the walk is not in a call. */
  const currentAt = (at: number, k: number, beat: string): number => {
    if (beat === "enter") {
      return entered.findIndex((value) => value === at);
    }
    if (beat === "return" || beat === "hit") {
      return values.findIndex((value, id) => returned[id] === at && value === k);
    }
    return -1;
  };

  const label = (id: number): string => "fib(" + String(values[id]) + ")";

  const stackAt = (at: number, k: number, beat: string): string[] => {
    const id = currentAt(at, k, beat);
    if (id < 0) return [];
    // A call the memo answers never goes on the stack: it returns straight into
    // the frame that asked, so at that beat the stack is the caller's.
    const frames: string[] = [];
    let walk = beat === "hit" ? parent[id] : id;
    while (walk >= 0) {
      frames.unshift(label(walk));
      walk = parent[walk];
    }
    return frames;
  };

  const callerOf = (at: number, k: number, beat: string): string => {
    const id = currentAt(at, k, beat);
    if (id < 0) return "none";
    const up = parent[id];
    return up < 0 ? "the caller" : label(up);
  };

  const needsOf = (at: number, k: number, beat: string): string => {
    const id = currentAt(at, k, beat);
    if (id < 0) return "nothing";
    const up = parent[id];
    if (up < 0) return "nothing";
    if (left[up] === id) return label(right[up]);
    return "nothing";
  };

  return {
    values,
    left,
    right,
    root,
    entered,
    returned,
    skipped,
    calls,
    statusAt,
    stackAt,
    callerOf,
    needsOf,
  };
}
