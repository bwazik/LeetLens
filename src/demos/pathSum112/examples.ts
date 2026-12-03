import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { tree: "5,4,8,11,#,13,4,7,2,#,#,#,1", target: "22" }, result: "true" },
  { input: { tree: "1,2,3", target: "5" }, result: "false" },
  { input: { tree: "1,2", target: "1" }, result: "false" },
  { input: { tree: "[]", target: "0" }, result: "false" },
];
