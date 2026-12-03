/**
 * The dev-only door to the generator. `apply: "serve"` keeps it out of every
 * build, so the production bundle has no route, no key and no server code. It
 * reads keys from the environment of the process that started the dev server, and
 * from an untracked `.env.local` at the repo root; the process environment wins.
 *
 *   OPENCODE_API_KEY=... GEMINI_API_KEY=... GROQ_API_KEY=... npm run dev
 *   GENERATE_REPLAY=replies.json npm run dev      (answers from a recording, spends nothing)
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { IncomingMessage } from "node:http";
import type { Plugin, ViteDevServer } from "vite";
import { chain, chainFromEnv } from "../llm/chain";
import { replayClient } from "../llm/replay";
import { isolatedGates } from "./isolated";
import { changedPaths } from "./scope";
import { createGenerateServer, type ServerDeps } from "./server";
import { exampleFolder } from "./write";

const MAX_BODY = 300_000;

/**
 * The pattern names, read from the file instead of imported. This plugin is part of
 * the Vite config, so anything it imports is a config dependency: importing
 * patterns.ts made every registration and every removal restart the dev server,
 * which dropped the request that was doing the work.
 */
export function patternNames(root: string): string[] {
  const file = path.join(root, "src", "demos", "patterns.ts");
  if (!existsSync(file)) return [];
  const text = readFileSync(file, "utf8");
  return [...text.matchAll(/name:\s*"([^"]+)"/g)].map((match) => match[1] ?? "");
}

function readBody(request: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    request.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error("body too large"));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      if (chunks.length === 0) return resolve(undefined);
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown);
      } catch {
        reject(new Error("body is not JSON"));
      }
    });
    request.on("error", reject);
  });
}

const FILE_KEYS = ["OPENCODE_API_KEY", "GEMINI_API_KEY", "GROQ_API_KEY", "GENERATE_REPLAY"];

/** Reads KEY=value lines for the known names only. A missing or unreadable file is just empty. */
export function parseEnvFile(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) continue;
    const match = /^(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
    if (!match || !FILE_KEYS.includes(match[1])) continue;
    let value = match[2].trim();
    const quote = value[0];
    if ((quote === '"' || quote === "'") && value.endsWith(quote) && value.length >= 2) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\s+#.*$/, "");
    }
    if (value !== "") out[match[1]] = value;
  }
  return out;
}

/** `.env.local` fills in what the process environment leaves unset; the environment wins. */
export function envWithLocalFile(root: string, env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const file = path.join(root, ".env.local");
  let fromFile: Record<string, string> = {};
  try {
    if (existsSync(file)) fromFile = parseEnvFile(readFileSync(file, "utf8"));
  } catch {
    fromFile = {};
  }
  const merged: NodeJS.ProcessEnv = { ...env };
  for (const [name, value] of Object.entries(fromFile)) {
    if (merged[name] === undefined || merged[name] === "") merged[name] = value;
  }
  return merged;
}

export function depsFromEnv(root: string, env: NodeJS.ProcessEnv): ServerDeps {
  const tiers = chainFromEnv(env);
  const replayFile = env.GENERATE_REPLAY;
  const replay = replayFile
    ? replayClient(JSON.parse(readFileSync(replayFile, "utf8")) as string[], "recording")
    : null;
  const secrets = [env.OPENCODE_API_KEY, env.GEMINI_API_KEY, env.GROQ_API_KEY].filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  const live = chain(tiers);
  return {
    root,
    mode: replay ? "replay" : tiers.length > 0 ? "live" : "none",
    tiers: replay ? ["recorded replies"] : tiers.map((tier) => tier.name),
    client: () => replay ?? (tiers.length > 0 ? live : null),
    secrets,
    runGates: isolatedGates(root),
    changed: () => changedPaths(root),
    patterns: patternNames(root),
    today: () => new Date().toISOString().slice(0, 10),
    modelFolder: () => exampleFolder(root),
  };
}

/**
 * Drop what the dev server remembers about the files a registration or a removal just
 * rewrote.
 *
 * A page is built from `src/demos/index.ts`, and the dev server keeps the transformed
 * copy of every module it has served. Normally its file watcher invalidates that copy
 * when the file changes, but the writes here are made by the server itself, and a
 * watcher can miss them (Windows is the one that does). Then a reload still hands the
 * browser the registry from before the change, and the new problem is missing from the
 * home page until the dev server is restarted. The route that changed the files says so
 * instead, so the cache is never the thing that decides.
 */
export function invalidateRegistry(server: ViteDevServer, files: string[]): void {
  for (const file of files) server.moduleGraph.onFileChange(file);
  // A folder that was deleted and generated again keeps its module node otherwise,
  // including a failed transform from the run that did not pass.
  server.moduleGraph.invalidateAll();
}

export function generatePlugin(): Plugin {
  return {
    name: "leetlens-generate",
    apply: "serve",
    configureServer(server) {
      const handler = createGenerateServer({
        ...depsFromEnv(server.config.root, envWithLocalFile(server.config.root, process.env)),
        onMutated: (event) => {
          // After the response is on the wire: a reload that lands first would cut off
          // the request that caused it.
          setImmediate(() => {
            invalidateRegistry(server, event.files);
            if (event.reload) server.ws.send({ type: "full-reload" });
          });
        },
      });
      server.middlewares.use("/__generate", (request, response) => {
        void (async () => {
          let body: unknown;
          try {
            body = request.method === "POST" ? await readBody(request) : undefined;
          } catch (error) {
            response.statusCode = 400;
            response.setHeader("content-type", "application/json");
            response.end(JSON.stringify({ error: (error as Error).message }));
            return;
          }
          const headers: Record<string, string | undefined> = {};
          for (const [name, value] of Object.entries(request.headers)) {
            headers[name] = Array.isArray(value) ? value.join(",") : value;
          }
          const result = await handler.handle({
            method: request.method ?? "GET",
            path: (request.url ?? "/").split("?")[0] ?? "/",
            headers,
            body,
            remote: request.socket.remoteAddress,
          });
          response.statusCode = result.status;
          response.setHeader("content-type", "application/json");
          response.setHeader("cache-control", "no-store");
          response.end(JSON.stringify(result.json));
        })();
      });
    },
  };
}
