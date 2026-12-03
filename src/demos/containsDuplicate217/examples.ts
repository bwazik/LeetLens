import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { numbers: "1, 2, 3, 1" }, result: "true" },
  { input: { numbers: "1, 2, 3, 4" }, result: "false" },
  { input: { numbers: "1, 1, 1, 3, 3, 4, 3, 2, 4, 2" }, result: "true" },
];
