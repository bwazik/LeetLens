import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { nums: "4, 5, 6, 7, 0, 1, 2", target: "0" }, result: "4" },
  { input: { nums: "4, 5, 6, 7, 0, 1, 2", target: "3" }, result: "-1" },
  { input: { nums: "1", target: "0" }, result: "-1" },
];
