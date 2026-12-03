import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { nums: "2,3,1,1,4" }, result: "true" },
  { input: { nums: "3,2,1,0,4" }, result: "false" },
  { input: { nums: "0" }, result: "true" },
];
