/**
 * 207, the one approach: take out whatever waits on nobody, and see whether
 * everything comes out.
 *
 * The beat is the edge going away, not the number going down: a prerequisite
 * being satisfied is a line disappearing from the picture.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function canFinish(numCourses, prerequisites) {
  const indegree = new Array(numCourses).fill(0);
  const after = [];
  for (let i = 0; i < numCourses; i += 1) after.push([]);
  for (const [course, need] of prerequisites) {
    after[need].push(course);
    indegree[course] += 1;
  }
  const order = [];
  const queue = [];
  // @step counts
  for (let i = 0; i < numCourses; i += 1) if (indegree[i] === 0) queue.push(i);
  // @step seed
  while (queue.length > 0) {
    const course = queue.shift();
    order.push(course);
    // @step take
    for (const next of after[course]) {
      indegree[next] -= 1;
      // @step release if indegree[next] > 0
      if (indegree[next] === 0) {
        queue.push(next);
        // @step free
      }
    }
  }
  // @step verdict if order.length === numCourses
  // @step stuck if order.length < numCourses
  return order.length === numCourses;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "canFinish";

/**
 * Captured at every beat. `edges` and `states` are read off the graph itself: an
 * edge is used up once the course it leaves has been taken and the loop has
 * reached that edge, and a course is stuck when the frontier ran dry and it never
 * came out. The algorithm keeps no drawing array of its own.
 */
export const WATCH: WatchEntry[] = [
  { name: "labels", expr: "labels" },
  { name: "column", expr: "column" },
  { name: "degree", expr: "indegree.slice()" },
  // The code's own names, so the debug table can be read beside the source.
  { name: "indegree", expr: "indegree.slice()" },
  { name: "order", expr: "order.slice()" },
  { name: "queue", expr: "queue.slice()" },
  { name: "course", expr: "typeof course === 'undefined' ? 'none' : course" },
  { name: "next", expr: "typeof next === 'undefined' ? 'none' : next" },
  {
    name: "edges",
    expr: `(() => {
      const here = typeof course === 'undefined' ? -1 : course;
      const upto = typeof next === 'undefined' || here < 0 ? -1 : after[here].indexOf(next);
      return edgeList
        .filter(([need, dependent]) => {
          if (!order.includes(need)) return true;
          if (need !== here) return false;
          return after[need].indexOf(dependent) > upto;
        })
        .map(([need, dependent]) => need + '>' + dependent);
    })()`,
  },
  {
    name: "states",
    expr: `(() => {
      const taken = new Set(order);
      const waiting = new Set(queue);
      const here = typeof course === 'undefined' ? -1 : course;
      const stalled = beat === 'stuck';
      return labels.map((c) =>
        c === here
          ? 'current'
          : taken.has(c)
            ? 'drained'
            : waiting.has(c)
              ? 'frontier'
              : stalled
                ? 'blocked'
                : 'unvisited',
      );
    })()`,
  },
  { name: "frontier", expr: "queue.slice()" },
  { name: "frontierIds", expr: "queue.map((c) => 'c' + c)" },
  { name: "at", expr: "typeof course === 'undefined' ? 'none' : course" },
  { name: "drained", expr: "order.length" },
  { name: "total", expr: "numCourses" },
  { name: "to", expr: "typeof next === 'undefined' ? 'none' : next" },
  { name: "needs", expr: "typeof next === 'undefined' ? 0 : indegree[next]" },
  { name: "stuck", expr: "labels.filter((c) => !order.includes(c)).join(', ')" },
  { name: "edgeCount", expr: "edgeList.length" },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  counts: "Count what each course still waits on: {edgeCount|pair} over {total|course}.",
  seed: "The courses that wait on nobody start in the frontier: {frontier}.",
  take: "Take {at} off the front. Every course that needs it loses one.",
  release: "The arrow {at} -> {to} is used up, but {to} still waits on {needs} more.",
  free: "{to} waits on nobody now, so it joins the back of the frontier.",
  verdict: "All {total|course} came out in order, so the answer is true.",
  stuck:
    "{drained} of {total|course} came out. {stuck} still wait on each other: a cycle, so false.",
};
