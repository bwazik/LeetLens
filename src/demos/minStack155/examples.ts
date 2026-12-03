import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { ops: "push 5, push 3, push 7, min, pop, min" }, result: "[3, 3]" },
  {
    input: { ops: "push -2, push 0, push -3, min, pop, min, pop, min" },
    result: "[-3, -2, -2]",
  },
  { input: { ops: "push 1, push 1, min, pop, min" }, result: "[1, 1]" },
];
