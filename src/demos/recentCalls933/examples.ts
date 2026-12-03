import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { pings: "1, 100, 3001, 3002" }, result: "[1, 2, 3, 3]" },
  { input: { pings: "1, 2, 3" }, result: "[1, 2, 3]" },
  { input: { pings: "1, 5000" }, result: "[1, 1]" },
];
