import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, confirmed by a person against the problem page. */
export const examples: DemoExample[] = [
  { input: { text: "ADOBECODEBANC", pattern: "ABC" }, result: "BANC" },
  { input: { text: "a", pattern: "a" }, result: "a" },
];
