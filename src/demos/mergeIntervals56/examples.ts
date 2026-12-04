import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, confirmed by a person against the problem page. */
export const examples: DemoExample[] = [
  { input: {"intervals":"1,3 2,6 8,10 15,18"}, result: "1,6 8,10 15,18" },
  { input: {"intervals":"1,4 4,5"}, result: "1,5" },
];
