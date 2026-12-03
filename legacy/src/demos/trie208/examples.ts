import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { words: "app, apple", queries: "app, appl" }, result: "true,false" },
  { input: { words: "car, card", queries: "car, ca" }, result: "true,false" },
  { input: { words: "a", queries: "a, b" }, result: "true,false" },
];
