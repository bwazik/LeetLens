import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "..");

describe("the gate child on a shape failure", () => {
  it("reports the shape failure as its only result and runs nothing after it", () => {
    // The fixture folder is real and its id is not "wrongId", so the shape check fails.
    const run = spawnSync(
      process.execPath,
      [
        "--import",
        "tsx",
        path.join(ROOT, "scripts", "gate-folder.ts"),
        "scripts/seed/fixtures/twoSum167",
        "--id=wrongId",
        "--approaches=nope",
        "--fields=",
      ],
      {
        cwd: ROOT,
        env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", NODE_ENV: "test" },
        encoding: "utf8",
        timeout: 120_000,
      },
    );
    const lines = String(run.stdout).trim().split("\n").filter(Boolean);
    expect(lines).toHaveLength(1);
    const report = JSON.parse(lines[0]);
    expect(report.ok).toBe(false);
    expect(report.gates).toHaveLength(1);
    expect(report.gates[0].gate).toBe("shape");
  }, 130_000);
});
