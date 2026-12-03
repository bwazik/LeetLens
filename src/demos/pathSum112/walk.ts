/**
 * The walk, replayed once so any beat can be described.
 *
 * The tree is fixed by the input, and so is the order of the calls: the code tries
 * the left child, and only tries the right one if the left came back false. This
 * file replays exactly that, recording for each call number who called it, what it
 * was handed, what it hands back, and what the frame below still wants - so a beat
 * can say where its answer lands and what that frame is still waiting for.
 *
 * The tree is drawn from these same arrays: present nodes only, children by index,
 * so a row with # in it does not leave a phantom cell in the picture.
 */
export interface Walk {
  /** The nodes that exist, in row order. */
  values: number[];
  left: number[];
  right: number[];
  root: number;
  /** How many calls the whole walk makes. */
  calls: number;
  answer: boolean;
  statusAt: (call: number, beat: string, entered: number) => string[];
  stackAt: (call: number, beat: string) => string[];
  callerOf: (call: number, beat: string) => string;
  needsOf: (call: number, beat: string) => string;
  valueAt: (call: number, beat: string) => string;
  pathAt: (call: number, beat: string) => string;
  remainingAt: (call: number, beat: string) => number;
  afterAt: (call: number, beat: string) => number;
  labelAt: (call: number, beat: string) => string;
}

/** Present nodes only, children at 2i+1 and 2i+2 of the row they were written in. */
function shape(row: Array<number | null>): {
  values: number[];
  left: number[];
  right: number[];
} {
  const at = new Map<number, number>();
  const present: number[] = [];
  row.forEach((value, index) => {
    if (value === null) return;
    at.set(index, present.length);
    present.push(index);
  });
  const values = present.map((index) => row[index] as number);
  const child = (index: number): number => {
    const found = at.get(index);
    return found === undefined ? -1 : found;
  };
  return {
    values,
    left: present.map((index) => child(2 * index + 1)),
    right: present.map((index) => child(2 * index + 2)),
  };
}

export function buildWalk(row: Array<number | null>, target: number): Walk {
  const { values, left, right } = shape(row);
  const label: string[] = ["none"];
  const parent: number[] = [0];
  const nodeAt: number[] = [-1];
  const result: boolean[] = [false];
  const remaining: number[] = [0];
  const after: number[] = [0];
  /** Per call: the number of times it was entered, and of times it returned. */
  const enteredAt: number[] = new Array<number>(values.length).fill(0);
  const returnedAt: number[] = new Array<number>(values.length).fill(0);
  let calls = 0;

  const go = (id: number, handed: number, from: number): boolean => {
    calls += 1;
    const me = calls;
    label[me] = "go(" + String(values[id]) + ", " + String(handed) + ")";
    nodeAt[me] = id;
    parent[me] = from;
    enteredAt[id] = me;
    remaining[me] = handed;
    const rest = handed - values[id];
    after[me] = rest;
    if (left[id] < 0 && right[id] < 0) {
      result[me] = rest === 0;
      returnedAt[id] = me;
      return result[me];
    }
    let found = false;
    if (left[id] >= 0) {
      found = go(left[id], rest, me);
    }
    if (!found && right[id] >= 0) {
      found = go(right[id], rest, me);
    }
    result[me] = found;
    returnedAt[id] = me;
    return found;
  };

  const answer = values.length === 0 ? false : go(0, target, 0);

  /** A call is live at every beat but the two that stand outside the walk. */
  const live = (call: number, beat: string): boolean =>
    call >= 1 && beat !== "open" && beat !== "done";

  /**
   * One state per node: the one being visited, the frames still on the stack, the
   * ones already returned, and the ones the walk has not reached. `entered` is how
   * many calls have been made by this beat: a node whose call number is within it
   * and is not on the stack has already returned, so it stays visited after the
   * walk climbs back up past it.
   */
  const statusAt = (call: number, beat: string, entered: number): string[] => {
    const onStack = new Set<number>();
    if (live(call, beat)) {
      let walk = call;
      while (walk >= 1) {
        onStack.add(nodeAt[walk]);
        walk = parent[walk];
      }
    }
    return values.map((_value, id) => {
      if (onStack.has(id)) return nodeAt[call] === id ? "current" : "queued";
      if (enteredAt[id] !== 0 && enteredAt[id] <= entered) return "visited";
      return "unvisited";
    });
  };

  const stackAt = (call: number, beat: string): string[] => {
    if (!live(call, beat)) return [];
    const frames: string[] = [];
    let walk = call;
    while (walk >= 1) {
      frames.unshift(label[walk]);
      walk = parent[walk];
    }
    return frames;
  };

  const callerOf = (call: number, beat: string): string => {
    if (!live(call, beat)) return "none";
    const up = parent[call];
    return up < 1 ? "the caller" : label[up];
  };

  const needsOf = (call: number, beat: string): string => {
    if (!live(call, beat)) return "nothing is waiting";
    if (parent[call] < 1) return "nothing above it is waiting";
    // Whether the frame below still has a branch to try is a fact about the tree,
    // not about the order of the calls: this call is its left child and it has a
    // right one. Reading it off the structure keeps it right on every beat.
    // A true short-circuits the OR above: the caller has its answer and its other
    // branch is never visited, so nothing above is still waiting on a child.
    if (beat !== "enter" && result[call]) {
      return "the frame it lands in needs nothing more, because a true is enough";
    }
    const above = nodeAt[parent[call]];
    const here = nodeAt[call];
    return left[above] === here && right[above] >= 0
      ? "the frame it lands in still needs its right child"
      : "the frame it lands in needs nothing more";
  };

  const valueAt = (call: number, beat: string): string => {
    if (!live(call, beat)) return "none";
    if (beat === "enter") return "so far";
    return result[call] ? "true" : "false";
  };

  const pathAt = (call: number, beat: string): string => {
    if (!live(call, beat)) return "none";
    const path: string[] = [];
    let walk = call;
    while (walk >= 1) {
      path.unshift(String(values[nodeAt[walk]]));
      walk = parent[walk];
    }
    return path.join(" → ");
  };

  const remainingAt = (call: number, beat: string): number =>
    live(call, beat) ? remaining[call] : 0;

  const afterAt = (call: number, beat: string): number => (live(call, beat) ? after[call] : 0);

  const labelAt = (call: number, beat: string): string => (live(call, beat) ? label[call] : "none");

  return {
    values,
    left,
    right,
    root: values.length === 0 ? -1 : 0,
    calls,
    answer,
    statusAt,
    stackAt,
    callerOf,
    needsOf,
    valueAt,
    pathAt,
    remainingAt,
    afterAt,
    labelAt,
  };
}
