import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { grid: "2,1,1 1,1,0 0,1,1" }, result: "4" },
  { input: { grid: "2,1,1 0,1,1 1,0,1" }, result: "-1" },
  { input: { grid: "0,2" }, result: "0" },
];
