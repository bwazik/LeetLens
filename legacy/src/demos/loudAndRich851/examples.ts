import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { richer: "1,0 2,1 3,1", quiet: "3,2,5,4" }, result: "[1, 1, 2, 3]" },
  { input: { richer: "", quiet: "0" }, result: "[0]" },
  { input: { richer: "1,0", quiet: "5,1" }, result: "[1, 1]" },
];
