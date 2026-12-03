/**
 * The answer 207 should produce, worked out a different way: walk the graph
 * depth-first with three colours and look for a back edge. A graph is finishable
 * exactly when it has no cycle, so this is the same question asked without a
 * queue and without in-degrees.
 */
import { buildGraph, parseCourses, parsePairs } from "./input";

export function expectedAnswer(courses: number, pairsText: string): string {
  const graph = buildGraph(courses, parsePairs(pairsText, courses));
  const colour = new Array<number>(courses).fill(0);
  let cycle = false;

  const visit = (course: number) => {
    if (cycle) return;
    colour[course] = 1;
    for (const next of graph.after[course]) {
      if (colour[next] === 1) {
        cycle = true;
        return;
      }
      if (colour[next] === 0) visit(next);
    }
    colour[course] = 2;
  };

  for (let i = 0; i < courses; i += 1) if (colour[i] === 0) visit(i);
  return cycle ? "false" : "true";
}

export function checkReference(values: Record<string, string>, result: string): string | null {
  const courses = parseCourses(values.numCourses ?? "");
  const expected = expectedAnswer(courses, values.prerequisites ?? "");
  const said = result.replace(/\s+/g, " ").trim();
  if (said !== expected) return "said " + said + ", but the walk says " + expected;
  return null;
}
