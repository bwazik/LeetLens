/**
 * What the home page shows after a problem is registered.
 *
 * The page is built from `PROBLEMS` in `src/demos/index.ts`, and the dev server keeps
 * the transformed copy of every module it has served. Its file watcher normally drops
 * that copy when the file changes, but a registration writes the file from inside the
 * dev server, and a watcher can miss it (Windows is the one that does). Then a reload
 * still hands the browser the registry from before the change, and the new problem is
 * missing from the home page until the dev server is restarted.
 *
 * The watcher is off in both tests below, so nothing but the fix can make the second
 * read see the new folder.
 */
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { createServer, type ViteDevServer } from "vite";
import { afterEach, describe, expect, it } from "vitest";
import { registerProblem } from "./register";
import { invalidateRegistry } from "./vite-plugin";

const ROOT = process.cwd();
const SRC191 = path.join(ROOT, "src", "demos", "numberOf1Bits191");
const ID = "fixture-bits-9191";
const FOLDER = "fixtureBits9191";
const PATTERN = "Bit Manipulation";

/**
 * A copy of the app with one extra problem folder that is not registered yet. It sits
 * inside the repo so the folders it imports resolve through the real node_modules.
 */
function appCopy(): string {
  const root = mkdtempSync(path.join(ROOT, "tmp-home-page-"));
  cpSync(path.join(ROOT, "src"), path.join(root, "src"), { recursive: true });
  // Registration must not need the README list or the repo's own tools here.
  rmSync(path.join(root, "README.md"), { force: true });
  const dir = path.join(root, "src", "demos", FOLDER);
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(SRC191)) {
    writeFileSync(
      path.join(dir, name),
      readFileSync(path.join(SRC191, name), "utf8").replaceAll("number-of-1-bits-191", ID),
    );
  }
  return root;
}

type Registry = { PROBLEMS: Array<{ id: string; label: string }> };

let server: ViteDevServer | null = null;
const copies: string[] = [];

afterEach(async () => {
  await server?.close();
  server = null;
  for (const copy of copies.splice(0)) rmSync(copy, { recursive: true, force: true });
});

async function start(root: string): Promise<ViteDevServer> {
  server = await createServer({
    root,
    configFile: false,
    logLevel: "silent",
    server: { middlewareMode: true, hmr: false, watch: null },
  });
  return server;
}

describe("a registered problem on the home page", () => {
  it("reaches the page without a restart, because the writer drops the cache", async () => {
    const root = appCopy();
    copies.push(root);
    const vite = await start(root);

    const before = (await vite.ssrLoadModule("/src/demos/index.ts")) as Registry;
    expect(before.PROBLEMS.map((problem) => problem.id)).not.toContain(ID);

    registerProblem(root, { folder: FOLDER, id: ID, pattern: PATTERN });
    invalidateRegistry(vite, [
      path.join(root, "src", "demos", "index.ts"),
      path.join(root, "src", "demos", "patterns.ts"),
      path.join(root, "src", "demos", "structure.test.ts"),
    ]);

    const after = (await vite.ssrLoadModule("/src/demos/index.ts")) as Registry;
    expect(after.PROBLEMS.map((problem) => problem.id)).toContain(ID);
  });

  it("is still the registry from before the change when nothing drops the cache", async () => {
    // Not a wish: this is the bug, pinned. Without the invalidation the second read is
    // the first module again, which is what a page showed after a reload.
    const root = appCopy();
    copies.push(root);
    const vite = await start(root);

    await vite.ssrLoadModule("/src/demos/index.ts");
    registerProblem(root, { folder: FOLDER, id: ID, pattern: PATTERN });

    const stale = (await vite.ssrLoadModule("/src/demos/index.ts")) as Registry;
    expect(stale.PROBLEMS.map((problem) => problem.id)).not.toContain(ID);
  });
});
