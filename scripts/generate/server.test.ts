/** The local endpoint on fixtures only. No model is called: the client is a recording. */
import { describe, expect, it } from "vitest";
import { replayClient } from "../llm/replay";
import { formatFileBlocks } from "./files";
import type { GateRunner } from "./isolated";
import { createGenerateServer, guard, scrub, type ServerDeps, type ServerRequest } from "./server";
import {
  mkdtempSync,
  mkdirSync,
  cpSync,
  rmSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const KEY = "sk-test-SENTINEL-0123456789abcdef";
const ROOT = process.cwd();

export const PROPOSAL = {
  status: "proposal",
  approaches: [
    {
      id: "clear-lowest",
      label: "clear the lowest bit",
      summary: "n & (n - 1) drops the lowest set bit, so the loop runs once per 1.",
      walk: "The row of bits loses one 1 per beat until it is empty.",
      canvas: "array",
      rail: ["scalar"],
      beats: 6,
      vars: [
        { name: "bits", type: "ints" },
        { name: "n", type: "int" },
      ],
      views: [
        { id: "array", kind: "array", label: "Bits", source: "bits" },
        { id: "scalar", kind: "scalar", label: "n", source: "n" },
      ],
      state: [
        { name: "bits", kind: "row", view: "array" },
        { name: "n", kind: "scalar", view: "scalar" },
      ],
    },
  ],
  fields: ["n"],
  examples: [
    { input: { n: "11" }, result: "3" },
    { input: { n: "128" }, result: "1" },
  ],
};

function request(over: Partial<ServerRequest> = {}): ServerRequest {
  return {
    method: "GET",
    path: "/status",
    headers: { host: "localhost:5173", "x-generate": "1", "content-type": "application/json" },
    body: undefined,
    remote: "127.0.0.1",
    ...over,
  };
}

const ok: GateRunner = () => ({
  ok: true,
  gates: [{ gate: "contract", ok: true, message: "fine" }],
});

function deps(over: Partial<ServerDeps> = {}): ServerDeps & { dir: string } {
  const dir = mkdtempSync(path.join(tmpdir(), "server-"));
  mkdirSync(path.join(dir, "src", "demos"), { recursive: true });
  for (const name of ["index.ts", "patterns.ts"])
    cpSync(path.join(ROOT, "src", "demos", name), path.join(dir, "src", "demos", name));
  return {
    dir,
    root: dir,
    mode: "replay",
    tiers: ["recorded replies"],
    client: () => replayClient([JSON.stringify(PROPOSAL)]),
    secrets: [KEY],
    runGates: ok,
    changed: () => [],
    patterns: ["bit-manipulation"],
    today: () => "2026-12-02",
    modelFolder: () => "(example)",
    ...over,
  };
}

describe("guard", () => {
  it("accepts only this machine, a local host, the same origin, the header and JSON", () => {
    expect(guard(request())).toBeNull();
    expect(guard(request({ remote: "10.0.0.5" }))).toMatch(/same machine/);
    expect(guard(request({ remote: undefined }))).toMatch(/same machine/);
    expect(guard(request({ headers: { host: "evil.example", "x-generate": "1" } }))).toMatch(
      /host/,
    );
    expect(
      guard(
        request({
          headers: { host: "localhost:5173", origin: "http://evil.example", "x-generate": "1" },
        }),
      ),
    ).toMatch(/cross-origin/);
    expect(guard(request({ headers: { host: "localhost:5173" } }))).toMatch(/x-generate/);
    expect(
      guard(
        request({
          method: "POST",
          headers: { host: "localhost", "x-generate": "1", "content-type": "text/plain" },
        }),
      ),
    ).toMatch(/JSON/);
  });
  it("accepts a same-origin Origin", () => {
    expect(
      guard(
        request({
          headers: { host: "localhost:5173", origin: "http://localhost:5173", "x-generate": "1" },
        }),
      ),
    ).toBeNull();
  });
});

describe("scrub", () => {
  it("removes key values and ignores short ones", () => {
    expect(scrub("a " + KEY + " b", [KEY])).toBe("a [key] b");
    expect(scrub("abc", ["abc"])).toBe("abc");
  });
});

describe("handler", () => {
  it("answers status with names only", async () => {
    const d = deps({ mode: "live", tiers: ["opencode"] });
    const res = await createGenerateServer(d).handle(request());
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.json)).not.toContain(KEY);
    expect(res.json).toMatchObject({ mode: "live", tiers: ["opencode"], busy: false });
    rmSync(d.dir, { recursive: true, force: true });
  });

  it("refuses a guarded request before doing anything", async () => {
    const d = deps();
    const res = await createGenerateServer(d).handle(request({ remote: "8.8.8.8" }));
    expect(res.status).toBe(403);
    rmSync(d.dir, { recursive: true, force: true });
  });

  it("requires confirmLive in live mode, and does not call the model without it", async () => {
    let calls = 0;
    const d = deps({
      mode: "live",
      client: () => {
        calls += 1;
        return replayClient([JSON.stringify(PROPOSAL)]);
      },
    });
    const handler = createGenerateServer(d);
    const body = { number: 191, title: "Number of 1 Bits" };
    const refused = await handler.handle(request({ method: "POST", path: "/propose", body }));
    expect(refused.status).toBe(400);
    expect(calls).toBe(0);
    const allowed = await handler.handle(
      request({ method: "POST", path: "/propose", body: { ...body, confirmLive: true } }),
    );
    expect(allowed.status).toBe(200);
    rmSync(d.dir, { recursive: true, force: true });
  });

  it("says plainly when there is no key and no recording", async () => {
    const d = deps({ mode: "none", client: () => null });
    const res = await createGenerateServer(d).handle(
      request({
        method: "POST",
        path: "/propose",
        body: { number: 191, title: "Number of 1 Bits" },
      }),
    );
    expect(res.status).toBe(503);
    rmSync(d.dir, { recursive: true, force: true });
  });

  it("rejects a body with an unknown field, such as a key", async () => {
    const d = deps();
    const res = await createGenerateServer(d).handle(
      request({
        method: "POST",
        path: "/propose",
        body: { number: 191, title: "Number of 1 Bits", apiKey: KEY },
      }),
    );
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.json)).not.toContain(KEY);
    rmSync(d.dir, { recursive: true, force: true });
  });

  it("never lets a key value out, even when a provider error contains one", async () => {
    const d = deps({
      client: () => ({
        generate: () => Promise.reject(new Error("401 for key " + KEY)),
      }),
    });
    const res = await createGenerateServer(d).handle(
      request({
        method: "POST",
        path: "/propose",
        body: { number: 191, title: "Number of 1 Bits" },
      }),
    );
    expect(res.status).toBe(502);
    expect(JSON.stringify(res.json)).not.toContain(KEY);
    rmSync(d.dir, { recursive: true, force: true });
  });

  it("refuses a second run while one is going", async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const files = Object.fromEntries(
      readdirSync(path.join(ROOT, "src/demos/numberOf1Bits191"))
        .filter((n) => n !== "provenance.ts" && n !== "examples.ts")
        .map((n) => [n, readFileSync(path.join(ROOT, "src/demos/numberOf1Bits191", n), "utf8")]),
    );
    const d = deps({
      client: () => ({
        generate: async () => {
          await gate;
          return { text: formatFileBlocks(files), provider: "r", model: "m" };
        },
      }),
    });
    const handler = createGenerateServer(d);
    const body = {
      number: 9191,
      title: "Fixture Bits",
      proposal: PROPOSAL,
      pick: ["clear-lowest"],
      examples: PROPOSAL.examples,
    };
    const first = await handler.handle(request({ method: "POST", path: "/run", body }));
    expect(first.status).toBe(202);
    const second = await handler.handle(request({ method: "POST", path: "/run", body }));
    expect(second.status).toBe(409);
    release();
    rmSync(d.dir, { recursive: true, force: true });
  });
});

describe("putting a folder that passed the gates onto the home page", () => {
  const ID = "fixture-bits-9191";
  const FOLDER = "fixtureBits9191";

  /** A folder that looks like one a run left behind, and a recording of what was changed. */
  function withFolder(): {
    deps: ServerDeps & { dir: string };
    dir: string;
    mutated: Array<{ files: string[]; reload: boolean }>;
  } {
    const mutated: Array<{ files: string[]; reload: boolean }> = [];
    const made = deps({
      patterns: ["Bit Manipulation"],
      onMutated: (event) => mutated.push(event),
    });
    mkdirSync(path.join(made.dir, "src", "demos", FOLDER), { recursive: true });
    writeFileSync(
      path.join(made.dir, "src", "demos", FOLDER, "index.ts"),
      'export const demo = { id: "' + ID + '", label: "9191 · Fixture Bits" };\n',
    );
    return { deps: made, dir: made.dir, mutated };
  }

  const body = (over: Record<string, unknown> = {}) => ({
    folder: FOLDER,
    id: ID,
    pattern: "Bit Manipulation",
    ...over,
  });

  it("registers it in the two files the page is built from", async () => {
    const made = withFolder();
    const handler = createGenerateServer(made.deps);
    const res = await handler.handle(request({ method: "POST", path: "/register", body: body() }));
    expect(res.status).toBe(200);
    expect(res.json).toMatchObject({ registered: true, folder: FOLDER, id: ID });
    const index = readFileSync(path.join(made.dir, "src", "demos", "index.ts"), "utf8");
    expect(index).toContain("import { demo as " + FOLDER + ' } from "./' + FOLDER + '";');
    expect(index).toMatch(new RegExp(FOLDER + ",\n\\];"));
    expect(readFileSync(path.join(made.dir, "src", "demos", "patterns.ts"), "utf8")).toContain(ID);
    rmSync(made.dir, { recursive: true, force: true });
  });

  it("reports the files it changed, so the dev server can drop its cache", async () => {
    const made = withFolder();
    const handler = createGenerateServer(made.deps);
    await handler.handle(request({ method: "POST", path: "/register", body: body() }));
    expect(made.mutated).toHaveLength(1);
    // No reload is pushed at a page that is already leaving for the home page.
    expect(made.mutated[0]?.reload).toBe(false);
    expect(made.mutated[0]?.files).toEqual([
      path.join(made.dir, "src", "demos", "index.ts"),
      path.join(made.dir, "src", "demos", "patterns.ts"),
      path.join(made.dir, "src", "demos", "structure.test.ts"),
      path.join(made.dir, "src", "demos", FOLDER),
    ]);
    rmSync(made.dir, { recursive: true, force: true });
  });

  it("refuses a pattern that does not exist, a folder that is not there, and a wrong id", async () => {
    const made = withFolder();
    const handler = createGenerateServer(made.deps);
    const before = readFileSync(path.join(made.dir, "src", "demos", "index.ts"), "utf8");
    const astrology = await handler.handle(
      request({ method: "POST", path: "/register", body: body({ pattern: "Astrology" }) }),
    );
    expect(astrology.status).toBe(400);
    expect(JSON.stringify(astrology.json)).toMatch(/no pattern named/);
    const missing = await handler.handle(
      request({ method: "POST", path: "/register", body: body({ folder: "notHere1" }) }),
    );
    expect(missing.status).toBe(404);
    const wrongId = await handler.handle(
      request({ method: "POST", path: "/register", body: body({ id: "fixture-bits-9999" }) }),
    );
    expect(wrongId.status).toBe(400);
    expect(JSON.stringify(wrongId.json)).toMatch(/declares/);
    expect(readFileSync(path.join(made.dir, "src", "demos", "index.ts"), "utf8")).toBe(before);
    expect(made.mutated).toEqual([]);
    rmSync(made.dir, { recursive: true, force: true });
  });
});
