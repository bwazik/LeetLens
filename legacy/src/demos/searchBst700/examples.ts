import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { values: "8, 4, 12, 2, 6, 10, 14", target: "4" }, result: "[2, 4, 6]" },
  { input: { values: "8, 4, 12, 2, 6, 10, 14", target: "6" }, result: "[6]" },
  { input: { values: "8, 4, 12", target: "9" }, result: "[]" },
];
