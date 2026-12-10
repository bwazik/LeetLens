import type { DemoExample } from "../../../../src/lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { numbers: "2, 7, 11, 15", target: "9" }, result: "[1, 2]" },
  { input: { numbers: "2, 3, 4", target: "6" }, result: "[1, 3]" },
  { input: { numbers: "-1, 0", target: "-1" }, result: "[1, 2]" },
];
