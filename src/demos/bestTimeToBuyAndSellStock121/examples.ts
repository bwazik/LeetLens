import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, confirmed by a person against the problem page. */
export const examples: DemoExample[] = [
  { input: {"prices":"[7,1,5,3,6,4]"}, result: "5" },
  { input: {"prices":"[7,6,4,3,1]"}, result: "0" },
];
