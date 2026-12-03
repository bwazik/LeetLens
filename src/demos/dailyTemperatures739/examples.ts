import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, confirmed by a person against the problem page. */
export const examples: DemoExample[] = [
  { input: { temperatures: "[73,74,75,71,69,72,76,73]" }, result: "[1,1,4,2,1,1,0,0]" },
  { input: { temperatures: "[30,40,50,60]" }, result: "[1,1,1,0]" },
  { input: { temperatures: "[30,60,90]" }, result: "[1,1,0]" },
];
