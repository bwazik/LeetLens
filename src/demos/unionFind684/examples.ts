import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { edges: "1-2, 3-4, 2-3, 5-6, 4-5, 6-1" }, result: "[6,1]" },
  { input: { edges: "1-2, 1-3, 2-3" }, result: "[2,3]" },
  { input: { edges: "1-2, 2-3, 3-4, 1-4, 1-5" }, result: "[1,4]" },
];
