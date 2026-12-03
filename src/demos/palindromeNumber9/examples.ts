import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { x: "121" }, result: "true" },
  { input: { x: "-121" }, result: "false" },
  { input: { x: "10" }, result: "false" },
  { input: { x: "12321" }, result: "true" },
];
