import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, confirmed by a person against the problem page. */
export const examples: DemoExample[] = [
  { input: { tokens: '["2","1","+","3","*"]' }, result: "9" },
  { input: { tokens: '["4","13","5","/","+"]' }, result: "6" },
  { input: { tokens: '["10","6","9","3","+","-11","*","/","*","17","+","5","+"]' }, result: "22" },
];
