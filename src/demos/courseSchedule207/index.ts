/**
 * 207. Course Schedule - one approach, so no chip row.
 *
 * The graph view is new here; what it exists for is the arrow that disappears
 * when a prerequisite is used up, and the nodes still standing when the frontier
 * runs dry.
 */
import { runProgram } from "../../lib/trace";
import { toPlan, type Plan } from "../../lib/plan";
import type { ApproachSpec, DemoSpec } from "../../lib/demo";
import { SOURCE, ENTRY, WATCH, NOTES } from "./source";
import { CSHARP } from "./display";
import {
  INPUT_COURSES,
  INPUT_PAIRS,
  buildGraph,
  parseCourses,
  parsePairs,
  randomValues,
} from "./input";
import { checkReference } from "./reference";
import { VIEWS, LAYOUT, LEGEND } from "./views";
import { examples } from "./examples";
import { provenance } from "./provenance";

export function buildPlan(courses: number = INPUT_COURSES, pairsText: string = INPUT_PAIRS): Plan {
  const pairs = parsePairs(pairsText, courses);
  const graph = buildGraph(courses, pairs);
  const input = String(courses) + " courses, " + String(pairs.length) + " pairs";

  const { trace } = runProgram({
    title: "207. Course Schedule",
    input,
    source: SOURCE,
    entry: ENTRY,
    args: [courses, pairs.map((pair) => [pair.course, pair.need])],
    watch: WATCH,
    notes: NOTES,
    context: {
      labels: Array.from({ length: courses }, (_, i) => i),
      column: graph.column,
      edgeList: graph.edges,
    },
  });

  return toPlan(trace, {
    id: "course-schedule-207",
    views: VIEWS,
    layout: LAYOUT,
    legend: LEGEND,
    legendLabel: "courses",
    display: { language: "C#", code: CSHARP, declaration: "export const CSHARP = [" },
    quote: false,
  });
}

export const approach: ApproachSpec = {
  id: "kahn",
  label: "take out whatever waits on nobody",
  summary:
    "Count what each course waits on, take out the ones that wait on nothing, and see whether every course comes out: O(courses + pairs).",
  build: (values) => buildPlan(parseCourses(values.numCourses ?? ""), values.prerequisites ?? ""),
  setup: (values) => {
    const courses = parseCourses(values.numCourses ?? "");
    const pairs = parsePairs(values.prerequisites ?? "", courses);
    return { args: [courses, pairs.map((pair) => [pair.course, pair.need])] };
  },
  run: { source: SOURCE, entry: ENTRY, watch: WATCH, notes: NOTES },
};

export const demo: DemoSpec = {
  id: "course-schedule-207",
  label: "207 · Course Schedule",
  fields: [
    {
      name: "numCourses",
      label: "courses",
      hint: "int",
      value: String(INPUT_COURSES),
      placeholder: "6",
    },
    {
      name: "prerequisites",
      label: "pairs",
      hint: "a needs b",
      value: INPUT_PAIRS,
      placeholder: "3,0 4,0 5,3",
      wide: true,
    },
  ],
  approaches: [approach],
  defaultApproach: approach.id,
  provenance,
  examples,
  randomValues,
  checkReference,
};
