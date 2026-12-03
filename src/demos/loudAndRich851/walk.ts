/**
 * The walk, replayed once so any beat can be described.
 *
 * The graph fixes the order of the calls: a person asks everyone richer than them,
 * in the order the pairs were written. This replay records, per call, who called
 * it, whether the memo answered it, what it hands back, and whether the frame below
 * still has people left to check. The source only knows its running call count and
 * the person in hand, so every accessor takes those two and finds the call.
 */
export interface Walk851 {
  labels: string[];
  columns: number[];
  edges: string[];
  answers: string[];
  calls: number;
  statusAt: (calls: number, person: number, beat: string) => string[];
  framesAt: (calls: number, person: number, beat: string) => string[];
  labelAt: (calls: number, person: number, beat: string) => string;
  callerOf: (calls: number, person: number, beat: string) => string;
  needsOf: (calls: number, person: number, beat: string) => string;
  valueAt: (calls: number, person: number, beat: string) => string;
  answersAt: (calls: number, person: number, beat: string) => string[];
}

export function buildWalk(richer: Array<[number, number]>, quiet: number[]): Walk851 {
  const n = quiet.length;
  /** Who is richer than me: the direction the question travels. */
  const richerThan: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of richer) richerThan[b].push(a);

  // Layer per person: the poorest sit in the left column, and every edge points at
  // least one column to the right, so a longer chain pushes its end further out.
  const columns = new Array<number>(n).fill(0);
  for (let pass = 0; pass < n; pass += 1) {
    for (let b = 0; b < n; b += 1) {
      for (const a of richerThan[b]) columns[a] = Math.max(columns[a], columns[b] + 1);
    }
  }

  const answer = new Array<number>(n).fill(-1);
  const solvedAt = new Array<number>(n).fill(0);
  const personOf: number[] = [-1];
  const parent: number[] = [0];
  const hit: boolean[] = [false];
  const value: number[] = [-1];
  const moreAfter: boolean[] = [false];
  /** The call count at the beat where each call hands its answer back. */
  const returnedAt: number[] = [0];
  /**
   * The order the beats happen in. Call counts tie - a run of returns all happen at
   * the same count - so "is this person answered yet" needs the beat's own place in
   * the walk, not the count.
   */
  const enterSeq: number[] = [-1];
  const returnSeq: number[] = [-1];
  let beats = 0;
  let calls = 0;

  const dfs = (person: number, from: number, more: boolean): number => {
    calls += 1;
    const me = calls;
    personOf[me] = person;
    parent[me] = from;
    hit[me] = answer[person] !== -1;
    moreAfter[me] = more;
    returnedAt[me] = 0;
    enterSeq[me] = beats;
    beats += 1;
    if (hit[me]) {
      value[me] = answer[person];
      returnedAt[me] = calls;
      returnSeq[me] = enterSeq[me];
      return value[me];
    }
    let best = person;
    const list = richerThan[person];
    for (let k = 0; k < list.length; k += 1) {
      const candidate = dfs(list[k], me, k < list.length - 1);
      if (quiet[candidate] < quiet[best]) best = candidate;
    }
    answer[person] = best;
    solvedAt[person] = me;
    value[me] = best;
    returnedAt[me] = calls;
    returnSeq[me] = beats;
    beats += 1;
    return best;
  };

  for (let person = 0; person < n; person += 1) dfs(person, 0, false);

  /**
   * The call this beat stands in. A call enters at its own number, but it comes
   * back out at whatever the count has reached by then, so a return is matched on
   * the number it returns at, and the person in hand tells siblings apart.
   */
  const callAt = (at: number, person: number, beat: string): number => {
    for (let id = 1; id < personOf.length; id += 1) {
      if (personOf[id] !== person) continue;
      if ((beat === "return" ? returnedAt[id] : id) === at) return id;
    }
    return 0;
  };

  const live = (at: number, beat: string): boolean => at >= 1 && beat !== "open" && beat !== "done";

  /** This beat's place in the walk, or -1 outside it. */
  const seqAt = (at: number, person: number, beat: string): number => {
    const id = live(at, beat) ? callAt(at, person, beat) : 0;
    if (id === 0) return -1;
    return beat === "return" ? returnSeq[id] : enterSeq[id];
  };

  /** A person counts as answered once its frame has come off the stack. */
  const answeredBy = (person: number, seq: number): boolean =>
    solvedAt[person] !== 0 && returnSeq[solvedAt[person]] <= seq;

  /** A memo hit pushes nothing: the stack at that beat is its caller's. */
  const framesAt = (at: number, person: number, beat: string): string[] => {
    if (!live(at, beat)) return [];
    const id = callAt(at, person, beat);
    if (id === 0) return [];
    const frames: string[] = [];
    let walk = hit[id] ? parent[id] : id;
    while (walk >= 1) {
      frames.unshift("dfs(" + String(personOf[walk]) + ")");
      walk = parent[walk];
    }
    return frames;
  };

  const statusAt = (at: number, person: number, beat: string): string[] => {
    const onStack = new Set<number>();
    const id = live(at, beat) ? callAt(at, person, beat) : 0;
    if (id !== 0) {
      let walk = hit[id] ? parent[id] : id;
      while (walk >= 1) {
        onStack.add(personOf[walk]);
        walk = parent[walk];
      }
    }
    return Array.from({ length: n }, (_unused, here) => {
      if (id !== 0 && personOf[id] === here) return "current";
      if (onStack.has(here)) return "frontier";
      if (id !== 0 && answeredBy(here, seqAt(at, person, beat))) return "drained";
      return "unvisited";
    });
  };

  const labelAt = (at: number, person: number, beat: string): string =>
    live(at, beat) ? "dfs(" + String(person) + ")" : "none";

  const callerOf = (at: number, person: number, beat: string): string => {
    const id = live(at, beat) ? callAt(at, person, beat) : 0;
    if (id === 0) return "none";
    const up = parent[id];
    return up < 1 ? "the loop outside" : "dfs(" + String(personOf[up]) + ")";
  };

  const needsOf = (at: number, person: number, beat: string): string => {
    const id = live(at, beat) ? callAt(at, person, beat) : 0;
    if (id === 0) return "nothing is waiting";
    if (parent[id] < 1) return "nothing is waiting on it";
    return moreAfter[id]
      ? "the frame it lands in still has richer people to check"
      : "the frame it lands in needs nothing more";
  };

  const valueAt = (at: number, person: number, beat: string): string => {
    const id = live(at, beat) ? callAt(at, person, beat) : 0;
    if (id === 0) return "none";
    if (beat === "enter") return "so far";
    return "person " + String(value[id]);
  };

  /** The answers as they stand at this beat: a person is answered once its call is. */
  const answersAt = (at: number, person: number, beat: string): string[] =>
    Array.from({ length: n }, (_unused, here) =>
      beat === "done" || answeredBy(here, seqAt(at, person, beat)) ? String(answer[here]) : "-",
    );

  return {
    labels: Array.from({ length: n }, (_unused, person) => String(person)),
    columns,
    edges: richer.map(([a, b]) => String(b) + ">" + String(a)),
    answers: answer.map((entry) => String(entry)),
    calls,
    statusAt,
    framesAt,
    labelAt,
    callerOf,
    needsOf,
    valueAt,
    answersAt,
  };
}
