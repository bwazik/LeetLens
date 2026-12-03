import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  { input: { s: "3[a]2[bc]" }, result: "aaabcbc" },
  { input: { s: "3[a2[c]]" }, result: "accaccacc" },
  { input: { s: "2[abc]3[cd]ef" }, result: "abcabccdcdcdef" },
];
