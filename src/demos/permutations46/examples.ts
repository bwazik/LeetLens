import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  {
    input: { nums: "1, 2, 3" },
    result: "[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]",
  },
  {
    input: { nums: "5, 6, 7" },
    result: "[[5,6,7],[5,7,6],[6,5,7],[6,7,5],[7,5,6],[7,6,5]]",
  },
  {
    input: { nums: "0, 2, 9" },
    result: "[[0,2,9],[0,9,2],[2,0,9],[2,9,0],[9,0,2],[9,2,0]]",
  },
];
