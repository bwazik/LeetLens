import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { numbers: "1, 2, 3, 4, 5" }, result: "[5, 4, 3, 2, 1]" },
  { input: { numbers: "1, 2" }, result: "[2, 1]" },
  { input: { numbers: "5, 4, 3, 2, 1" }, result: "[1, 2, 3, 4, 5]" },
];
