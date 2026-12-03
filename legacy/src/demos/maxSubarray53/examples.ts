import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { nums: "-2, 1, -3, 4, -1, 2" }, result: "5" },
  { input: { nums: "-2, 1" }, result: "1" },
  { input: { nums: "-3, -1, -2" }, result: "-1" },
];
