import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { numCourses: "6", prerequisites: "3,0 4,0 5,3 5,4 1,2 2,1" }, result: "false" },
  { input: { numCourses: "3", prerequisites: "1,0 2,1" }, result: "true" },
  { input: { numCourses: "2", prerequisites: "1,0 0,1" }, result: "false" },
];
