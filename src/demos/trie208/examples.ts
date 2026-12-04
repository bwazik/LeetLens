import type { DemoExample } from "../../lib/demo";

/** Worked examples the solution has to reproduce, whatever the reference says. */
export const examples: DemoExample[] = [
  {
    input: { words: "apple", searches: "app", prefixes: "app" },
    result: 'search "app" = false, startsWith "app" = true',
  },
  {
    input: { words: "app, apple", searches: "app, appl", prefixes: "app, appl" },
    result:
      'search "app" = true, search "appl" = false, startsWith "app" = true, startsWith "appl" = true',
  },
  {
    input: { words: "a", searches: "a, b", prefixes: "" },
    result: 'search "a" = true, search "b" = false',
  },
];
