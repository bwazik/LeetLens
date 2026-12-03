import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  {
    input: { matrix: "1,2,3,4 5,6,7,8 9,10,11,12 13,14,15,16" },
    result: "13,9,5,1 14,10,6,2 15,11,7,3 16,12,8,4",
  },
  { input: { matrix: "1,2 3,4" }, result: "3,1 4,2" },
  { input: { matrix: "1,2,3 4,5,6 7,8,9" }, result: "7,4,1 8,5,2 9,6,3" },
];
