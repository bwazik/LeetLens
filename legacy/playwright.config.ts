import { defineConfig, devices } from "@playwright/test";

/**
 * One browser, the real app, the dev server: the smoke test runs against the
 * same code the reader runs, and dev mode is where React still reports a
 * duplicate key, so a warning there fails the run.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "off",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev -- --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
    // SIGKILL would leave Vite's command lock behind, and the next run would
    // refuse to start a second server for the same project.
    gracefulShutdown: { signal: "SIGTERM", timeout: 1_000 },
    timeout: 120_000,
  },
});
