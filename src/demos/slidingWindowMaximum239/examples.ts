import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, confirmed by a person against the problem page. */
export const examples: DemoExample[] = [
  { input: { nums: "1 3 -1 -3 5 3 6 7", k: "3" }, result: "3 3 5 5 6 7" },
  { input: { nums: "1", k: "1" }, result: "1" },
];
