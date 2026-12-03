import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { depsFromEnv, envWithLocalFile, parseEnvFile } from "./vite-plugin";

const FAKE = "fake-key-not-real-0000";

describe(".env.local for the dev generator", () => {
  it("reads known names, quotes, comments and export", () => {
    const text = [
      "# a comment",
      "OPENCODE_API_KEY=" + FAKE + " # trailing",
      'GEMINI_API_KEY="quoted-value-0000"',
      "export GROQ_API_KEY='single-0000'",
      "UNRELATED=nope",
      "GENERATE_REPLAY=",
    ].join("\n");
    expect(parseEnvFile(text)).toEqual({
      OPENCODE_API_KEY: FAKE,
      GEMINI_API_KEY: "quoted-value-0000",
      GROQ_API_KEY: "single-0000",
    });
  });

  it("lets the process environment win and fills only what it leaves unset", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "envfile-"));
    writeFileSync(
      path.join(dir, ".env.local"),
      "OPENCODE_API_KEY=from-file-0000\nGROQ_API_KEY=groq-file-0000\n",
    );
    const merged = envWithLocalFile(dir, { OPENCODE_API_KEY: "from-env-0000" });
    expect(merged.OPENCODE_API_KEY).toBe("from-env-0000");
    expect(merged.GROQ_API_KEY).toBe("groq-file-0000");
    rmSync(dir, { recursive: true, force: true });
  });

  it("treats a missing file as nothing, and the screen's mode stays none", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "envfile-"));
    const deps = depsFromEnv(dir, envWithLocalFile(dir, {}));
    expect(deps.mode).toBe("none");
    expect(deps.client()).toBeNull();
    rmSync(dir, { recursive: true, force: true });
  });

  it("goes live from the file alone, and scrubs the file's key value", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "envfile-"));
    writeFileSync(path.join(dir, ".env.local"), "OPENCODE_API_KEY=" + FAKE + "\n");
    const deps = depsFromEnv(dir, envWithLocalFile(dir, {}));
    expect(deps.mode).toBe("live");
    expect(deps.secrets).toContain(FAKE);
    rmSync(dir, { recursive: true, force: true });
  });

  it("is git-ignored, so a key in it cannot be committed", () => {
    const result = spawnSync("git", ["check-ignore", "-q", ".env.local"], { cwd: process.cwd() });
    expect(result.status).toBe(0);
  });
});
