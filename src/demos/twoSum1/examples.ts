import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { numbers: "2, 7, 11, 15", target: "9" }, result: "[0, 1]" },
  { input: { numbers: "3, 2, 4", target: "6" }, result: "[1, 2]" },
  { input: { numbers: "3, 3", target: "6" }, result: "[0, 1]" },
];
