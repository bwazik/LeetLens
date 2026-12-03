import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { numbers: "3, 2, 1, 5, 6, 4", k: "2" }, result: "5" },
  { input: { numbers: "5, 1, 5, 2", k: "3" }, result: "2" },
  { input: { numbers: "1, 2", k: "1" }, result: "2" },
];
