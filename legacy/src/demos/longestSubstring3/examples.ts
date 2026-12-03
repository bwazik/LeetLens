import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { s: "abcabcbb" }, result: "3" },
  { input: { s: "bbbbb" }, result: "1" },
  { input: { s: "pwwkew" }, result: "3" },
];
