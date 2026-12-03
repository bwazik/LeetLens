import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { tree: "3, 9, 20, null, null, 15, 7" }, result: "[[3], [9, 20], [15, 7]]" },
  { input: { tree: "1" }, result: "[[1]]" },
  { input: { tree: "1, 2, 3" }, result: "[[1], [2, 3]]" },
];
