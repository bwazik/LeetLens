import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/**
 * One test config for the whole repo: the app's own tests next to the code they
 * describe, and the scripts' tests beside the scripts.
 *
 * The default environment is `node`, because the trace runner executes demo
 * source and must see the same globals it sees when a page is built. The
 * component tests ask for jsdom themselves with `// @vitest-environment jsdom`.
 */
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
  },
});
