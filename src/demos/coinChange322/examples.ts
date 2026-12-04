import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, confirmed by a person against the problem page. */
export const examples: DemoExample[] = [
  { input: { coins: "1 2 5", amount: "11" }, result: "3" },
  { input: { coins: "2", amount: "3" }, result: "-1" },
];
