import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { nums: "5, 2, 3, 1, 4, 6, 8, 7" }, result: "1,2,3,4,5,6,7,8" },
  { input: { nums: "5, 1, 1, 2, 0, 0" }, result: "0,0,1,1,2,5" },
  { input: { nums: "3, 1, 4, 2" }, result: "1,2,3,4" },
];
