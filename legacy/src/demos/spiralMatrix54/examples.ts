import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { grid: "1,2,3 4,5,6 7,8,9" }, result: "[1, 2, 3, 6, 9, 8, 7, 4, 5]" },
  { input: { grid: "1,2 3,4" }, result: "[1, 2, 4, 3]" },
  { input: { grid: "1,2,3" }, result: "[1, 2, 3]" },
];
