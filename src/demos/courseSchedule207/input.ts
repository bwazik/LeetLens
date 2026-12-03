/** Typed input for 207: how many courses, and the pairs saying which needs which. */
export const INPUT_COURSES = 6;
export const INPUT_PAIRS = "3,0 4,0 5,3 5,4 1,2 2,1";

/** Caps that keep a typed graph drawable. */
export const MAX_COURSES = 7;
export const MAX_PAIRS = 12;

export interface Pair {
  /** The course that has to be taken. */
  course: number;
  /** The course it waits on. */
  need: number;
}

function whole(text: string, what: string, courses: number): number {
  if (!/^\d+$/.test(text)) {
    throw new Error('"' + text + '" is not a course number for ' + what + ".");
  }
  const value = Number(text);
  if (value >= courses) {
    throw new Error(
      "Courses are numbered 0 to " + String(courses - 1) + "; " + text + " is outside that.",
    );
  }
  return value;
}

export function parseCourses(raw: string): number {
  const text = raw.trim();
  if (!/^\d+$/.test(text)) {
    throw new Error('"' + raw + '" is not a whole number of courses.');
  }
  const count = Number(text);
  if (count < 2) throw new Error("A graph needs at least two courses.");
  if (count > MAX_COURSES) {
    throw new Error(
      "That is " + String(count) + " courses; the picture holds " + String(MAX_COURSES) + ".",
    );
  }
  return count;
}

/** "3,0 4,0" or "[[3,0],[4,0]]" -> pairs, in the order they are typed. */
export function parsePairs(raw: string, courses: number): Pair[] {
  const parts = raw
    .replace(/[[\]]/g, " ")
    .split(/[\s,]+/)
    .filter(Boolean);
  if (parts.length === 0) throw new Error("Type at least one pair, like 1,0.");
  if (parts.length % 2 !== 0) {
    throw new Error("Prerequisites come in pairs: the course, then what it needs.");
  }
  if (parts.length / 2 > MAX_PAIRS) {
    throw new Error(
      "That is " +
        String(parts.length / 2) +
        " pairs; the picture holds " +
        String(MAX_PAIRS) +
        ".",
    );
  }
  const pairs: Pair[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    const course = whole(parts[i], "a course", courses);
    const need = whole(parts[i + 1], "a prerequisite", courses);
    if (course === need) throw new Error("Course " + String(course) + " cannot need itself.");
    pairs.push({ course, need });
  }
  const seen = new Set(pairs.map((pair) => String(pair.course) + ">" + String(pair.need)));
  if (seen.size !== pairs.length) throw new Error("The same pair is typed twice.");
  return pairs;
}

export interface Graph {
  courses: number;
  /** [prerequisite, dependent]: the arrow's direction on the picture. */
  edges: Array<[number, number]>;
  /** after[a] = the courses that need a. */
  after: number[][];
  /** How many courses each one still waits on. */
  indegree: number[];
  /** Which column each course sits in. */
  column: number[];
}

/**
 * Columns for the picture: a course sits one column right of the last thing it
 * waits on. A course in a cycle can never be placed that way, so every leftover
 * goes in one column at the far right - which is exactly where the picture says
 * "stuck".
 */
function columnsOf(courses: number, after: number[][], indegree: number[]): number[] {
  const left = indegree.slice();
  const queue: number[] = [];
  for (let i = 0; i < courses; i += 1) if (left[i] === 0) queue.push(i);

  const column = new Array<number>(courses).fill(0);
  const placed = new Set<number>();
  while (queue.length > 0) {
    const course = queue.shift() as number;
    placed.add(course);
    for (const next of after[course]) {
      column[next] = Math.max(column[next], column[course] + 1);
      left[next] -= 1;
      if (left[next] === 0) queue.push(next);
    }
  }

  let deepest = 0;
  for (const course of placed) deepest = Math.max(deepest, column[course]);
  for (let i = 0; i < courses; i += 1) if (!placed.has(i)) column[i] = deepest + 1;
  return column;
}

export function buildGraph(courses: number, pairs: Pair[]): Graph {
  const after: number[][] = [];
  for (let i = 0; i < courses; i += 1) after.push([]);
  const indegree = new Array<number>(courses).fill(0);
  const edges: Array<[number, number]> = [];
  for (const pair of pairs) {
    after[pair.need].push(pair.course);
    indegree[pair.course] += 1;
    edges.push([pair.need, pair.course]);
  }
  return { courses, edges, after, indegree, column: columnsOf(courses, after, indegree) };
}

/** A valid random graph, from the same bounds the parser enforces. */
export function randomValues(random: () => number): Record<string, string> {
  const courses = 3 + Math.floor(random() * (MAX_COURSES - 2));
  const count = 1 + Math.floor(random() * 5);
  const pairs: string[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (pairs.length < count && guard < 80) {
    guard += 1;
    const course = Math.floor(random() * courses);
    const need = Math.floor(random() * courses);
    const key = String(course) + ">" + String(need);
    if (course === need || seen.has(key)) continue;
    seen.add(key);
    pairs.push(String(course) + "," + String(need));
  }
  return { numCourses: String(courses), prerequisites: pairs.join(" ") };
}
