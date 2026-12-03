import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { grid: "1100 1001 0011 0100" }, result: "3" },
  { input: { grid: "101 010" }, result: "3" },
  { input: { grid: "1110 0100" }, result: "1" },
];
