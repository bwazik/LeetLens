import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { text: "never odd or even" }, result: "true" },
  { input: { text: "race a car" }, result: "false" },
  { input: { text: "0P" }, result: "false" },
];
