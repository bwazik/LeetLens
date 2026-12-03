/**
 * What registering and unregistering both do after they edit the registry files.
 *
 * Both run the repo's own tools through Node rather than a shell, because the same
 * code has to work from PowerShell, where `NAME=value command` is not a thing and a
 * bare `npx` is `npx.cmd`.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

/** The JavaScript entry of an installed package's command, wherever npm put it. */
function toolEntry(pkg: string, bin: string): string | null {
  try {
    const require = createRequire(import.meta.url);
    const manifest = require.resolve(pkg + "/package.json");
    const parsed = JSON.parse(readFileSync(manifest, "utf8")) as {
      bin?: string | Record<string, string>;
    };
    const relative = typeof parsed.bin === "string" ? parsed.bin : parsed.bin?.[bin];
    if (!relative) return null;
    return path.join(path.dirname(manifest), relative);
  } catch {
    return null;
  }
}

function runTool(root: string, entry: string, args: string[], env?: NodeJS.ProcessEnv) {
  return spawnSync(process.execPath, [entry, ...args], {
    cwd: root,
    encoding: "utf8",
    timeout: 120_000,
    env: env ?? process.env,
  });
}

/** Format the files an edit touched with the repo's own Prettier, so the format check stays green. */
export function formatFiles(root: string, files: string[]): void {
  if (!existsSync(path.join(root, ".prettierrc.json"))) return;
  const entry = toolEntry("prettier", "prettier");
  if (!entry) return;
  runTool(root, entry, ["--write", ...files]);
}

/**
 * The README's problem list is generated from the registry. Regenerate it the way its
 * own test says to, with UPDATE_README in the child's environment object. Only in a
 * real checkout (one with a README and the structure test).
 */
export function refreshReadme(root: string): void {
  if (
    !existsSync(path.join(root, "README.md")) ||
    !existsSync(path.join(root, "src", "demos", "structure.test.ts"))
  ) {
    return;
  }
  const entry = toolEntry("vitest", "vitest");
  if (!entry) {
    throw new Error("vitest is not installed, so the README list could not be regenerated");
  }
  const run = runTool(root, entry, ["run", "src/demos/readme.test.ts"], {
    ...process.env,
    UPDATE_README: "1",
  });
  if (run.status !== 0) {
    const said = String(run.error ? run.error.message : run.stdout || run.stderr);
    throw new Error(
      "the registry changed, but regenerating the README list failed: " + said.slice(-300),
    );
  }
}
