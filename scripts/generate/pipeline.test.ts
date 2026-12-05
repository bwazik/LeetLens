import { spawnSync } from "node:child_process";
/**
 * The pipeline on recorded replies. Nothing here calls a model: the client is a
 * recording, and the gate runner is either a stub or the real isolated gates run
 * on a throwaway problem folder that the test removes.
 */
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { initialValues } from "../../src/lib/demo";
import { PROBLEMS } from "../../src/demos";
import { replayClient } from "../llm/replay";
import { allMutants, mutants, mutationGate } from "./mutate";
import { checkFiles, formatFileBlocks, writeFiles } from "./files";
import { isolatedGates, type GateReport, type GateRunner } from "./isolated";
import { runPipeline, gateSignature, type GatesEvent, type PipelineInput } from "./pipeline";
import type { ApproachProposal } from "./proposal";
import type { LlmClient, LlmRequest } from "../llm/types";
import { registerProblem } from "./register";
import { changedPaths } from "./scope";
import { createGenerateServer } from "./server";
import { findRegistered, unregisterProblem } from "./unregister";

const ROOT = process.cwd();
const SRC191 = path.join(ROOT, "src", "demos", "numberOf1Bits191");

const APPROACHES: ApproachProposal[] = [
  {
    id: "clear-lowest",
    label: "clear the lowest bit",
    summary: "n & (n - 1) drops the lowest set bit, so the loop runs once per 1.",
    walk: "The row of bits loses one 1 per beat until it is empty.",
    canvas: "array",
    rail: ["scalar"],
    beats: 6,
    state: [
      { name: "bits", kind: "row", view: "array" },
      { name: "nValue", kind: "scalar", view: "scalar" },
      { name: "count", kind: "scalar", view: "scalar" },
    ],
  },
  {
    id: "shift",
    label: "read and shift",
    summary: "Read the lowest bit, shift right, repeat for every bit position.",
    walk: "A pointer reads each bit position of the row from the low end.",
    canvas: "array",
    rail: ["scalar"],
    beats: 10,
    state: [
      { name: "bits", kind: "row", view: "array" },
      { name: "nValue", kind: "scalar", view: "scalar" },
      { name: "count", kind: "scalar", view: "scalar" },
    ],
  },
];
const EXAMPLES = [
  { input: { n: "11" }, result: "3" },
  { input: { n: "128" }, result: "1" },
  { input: { n: "255" }, result: "8" },
];
const PROBLEM = { number: 9191, title: "Fixture Bits" };
const ID = "fixture-bits-9191";
const FOLDER = "fixtureBits9191";

/** What a good model reply looks like: 191's real files under the throwaway id. */
function fixtureFiles(edit?: (files: Record<string, string>) => void): Record<string, string> {
  const files: Record<string, string> = {};
  for (const name of readdirSync(SRC191)) {
    if (name === "provenance.ts" || name === "examples.ts") continue;
    files[name] = readFileSync(path.join(SRC191, name), "utf8").replaceAll(
      "number-of-1-bits-191",
      ID,
    );
  }
  edit?.(files);
  return files;
}
const reply = (files: Record<string, string>): string => formatFileBlocks(files);

function tempRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), "pipeline-"));
  mkdirSync(path.join(root, "src", "demos"), { recursive: true });
  for (const name of ["index.ts", "patterns.ts"]) {
    cpSync(path.join(ROOT, "src", "demos", name), path.join(root, "src", "demos", name));
  }
  return root;
}

const cleanups: string[] = [];
afterEach(() => {
  for (const target of cleanups.splice(0)) rmSync(target, { recursive: true, force: true });
});

function passing(): GateRunner {
  return () => ({ ok: true, gates: [{ gate: "contract", ok: true, message: "fine" }] });
}
function failing(message: string): GateRunner {
  return () => ({ ok: false, gates: [{ gate: "differential", ok: false, message }] });
}

function base(root: string, client: PipelineInput["client"], runGates: GateRunner): PipelineInput {
  return {
    root,
    client,
    runGates,
    problem: PROBLEM,
    approaches: APPROACHES,
    examples: EXAMPLES,
    fields: ["n"],
    modelFolder: "(the example folder)",
    today: "2026-12-02",
    changed: () => [],
  };
}

describe("mutants", () => {
  it("changes one operator or number at a time, and never inside a string or comment", () => {
    const source = 'let a = 1 + 2; // a + b < c\nconst s = "x < y";\nif (a < 3) a = a - 1;';
    const list = allMutants(source);
    const text = list.map((mutant) => mutant.description);
    expect(text).toContain("+ to - at line 1");
    expect(text).toContain("< to <= at line 3");
    expect(list.every((mutant) => mutant.source.includes('"x < y"'))).toBe(true);
    expect(list.every((mutant) => mutant.source.includes("// a + b < c"))).toBe(true);
    expect(list.every((mutant) => mutant.source !== source)).toBe(true);
  });
  it("spreads a limited set across the whole source", () => {
    const source = Array.from({ length: 40 }, (_, line) => "x = x + " + String(line) + ";").join(
      "\n",
    );
    const few = mutants(source, 5);
    expect(few).toHaveLength(5);
    const lines = few.map((mutant) => Number(/line (\d+)/.exec(mutant.description)?.[1]));
    expect(Math.max(...lines) - Math.min(...lines)).toBeGreaterThan(20);
  });
});

describe("the mutation gate", () => {
  it("passes on a real problem whose reference and examples are doing their job", () => {
    const spec = PROBLEMS.find((problem) => problem.id === "number-of-1-bits-191");
    expect(spec).toBeDefined();
    if (!spec) return;
    const result = mutationGate(spec);
    expect(result.message).toMatch(/clear-lowest: \d+ of \d+ broken versions caught/);
    expect(result.ok).toBe(true);
  });
  it("fails when nothing would notice a broken solution", () => {
    const spec = PROBLEMS.find((problem) => problem.id === "number-of-1-bits-191");
    if (!spec) throw new Error("191 is missing");
    const blind = {
      ...spec,
      examples: [{ input: { n: "0" }, result: "0" }],
      randomValues: () => ({ n: "0" }),
      checkReference: () => null,
    };
    const result = mutationGate(blind, { minKillRate: 1 });
    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/got through/);
    void initialValues;
  });
});

describe("what the model may write", () => {
  const ok = { "index.ts": "", "input.ts": "", "reference.ts": "", "views.ts": "", "shift.ts": "" };
  it("accepts a complete set", () => {
    expect(checkFiles(ok, ["shift"])).toEqual([]);
  });
  it("names what is missing", () => {
    expect(checkFiles({ "index.ts": "" }, ["shift"]).join(" ")).toMatch(/no block for input\.ts/);
    expect(checkFiles({ "index.ts": "" }, ["shift"]).join(" ")).toMatch(/no block for shift\.ts/);
  });
  it("refuses paths, reserved names, outside imports and process access", () => {
    expect(checkFiles({ ...ok, "../evil.ts": "" }, ["shift"]).join(" ")).toMatch(
      /not an allowed file name/,
    );
    expect(checkFiles({ ...ok, "provenance.ts": "" }, ["shift"]).join(" ")).toMatch(
      /written by the pipeline/,
    );
    expect(
      checkFiles({ ...ok, "bits.ts": 'import fs from "node:fs";' }, ["shift"]).join(" "),
    ).toMatch(/not allowed; import only from/);
    expect(
      checkFiles({ ...ok, "bits.ts": 'import x from "../other/x";' }, ["shift"]).join(" "),
    ).toMatch(/not allowed; import only from/);
    expect(
      checkFiles({ ...ok, "bits.ts": "const a = process.env.KEY;" }, ["shift"]).join(" "),
    ).toMatch(/is not allowed/);
    expect(
      checkFiles({ ...ok, "bits.ts": 'const m = await import("fs");' }, ["shift"]).join(" "),
    ).toMatch(/dynamic import/);
  });
  it("allows the app's own lib and the folder's own files", () => {
    const files = {
      ...ok,
      "bits.ts": 'import { a } from "../../lib/trace";\nimport { b } from "./input";',
    };
    expect(checkFiles(files, ["shift"])).toEqual([]);
  });
  it("will not write outside the folder", () => {
    const root = mkdtempSync(path.join(tmpdir(), "write-"));
    cleanups.push(root);
    expect(() => writeFiles(root, { "../x.ts": "" })).toThrow(/outside/);
    expect(() => writeFiles(root, { "provenance.ts": "" })).toThrow(/outside/);
  });
});

describe("registration", () => {
  it("adds the import, the list entry and the pattern entry, once", () => {
    const root = tempRoot();
    cleanups.push(root);
    registerProblem(root, { folder: FOLDER, id: ID, pattern: "Bit Manipulation" });
    const index = readFileSync(path.join(root, "src/demos/index.ts"), "utf8");
    const patterns = readFileSync(path.join(root, "src/demos/patterns.ts"), "utf8");
    expect(index).toContain('import { demo as fixtureBits9191 } from "./fixtureBits9191";');
    expect(index).toMatch(/fixtureBits9191,\n\];/);
    // The fixture is appended after whatever the pattern already lists, so the
    // assertion holds as the registry grows.
    expect(patterns).toMatch(
      /Bit Manipulation", problems: \[[^\]]*"number-of-1-bits-191"[^\]]*"fixture-bits-9191"\]/,
    );
    expect(() =>
      registerProblem(root, { folder: FOLDER, id: ID, pattern: "Bit Manipulation" }),
    ).toThrow(/already/);
  });
  it("refuses a pattern that does not exist, and leaves both files alone", () => {
    const root = tempRoot();
    cleanups.push(root);
    const before = readFileSync(path.join(root, "src/demos/index.ts"), "utf8");
    expect(() => registerProblem(root, { folder: FOLDER, id: ID, pattern: "Astrology" })).toThrow(
      /no pattern/,
    );
    expect(readFileSync(path.join(root, "src/demos/index.ts"), "utf8")).toBe(before);
  });
});

describe("the pipeline, on recorded replies and stub gates", () => {
  it("passes on the first try, records where it came from, and stops short of the registry without a pattern", async () => {
    const root = tempRoot();
    cleanups.push(root);
    const before = readFileSync(path.join(root, "src/demos/index.ts"), "utf8");
    const client = replayClient([reply(fixtureFiles())]);
    const result = await runPipeline(base(root, client, passing()));
    expect(result).toMatchObject({ status: "passed", attempts: 1, registered: false });
    const provenance = readFileSync(path.join(root, "src/demos", FOLDER, "provenance.ts"), "utf8");
    expect(provenance).toMatch(/promptHash: "[0-9a-f]{64}"/);
    expect(provenance).toContain('model: "recorded"');
    expect(provenance).toContain("attempts: 1");
    expect(readFileSync(path.join(root, "src/demos", FOLDER, "examples.ts"), "utf8")).toContain(
      '"128"',
    );
    expect(readFileSync(path.join(root, "src/demos/index.ts"), "utf8")).toBe(before);
  });
  it("passes meta to the model and reports one gates event per try", async () => {
    const root = tempRoot();
    cleanups.push(root);
    const requests: LlmRequest[] = [];
    const client: LlmClient = {
      generate: (request) => {
        requests.push(request);
        return Promise.resolve({
          text: reply(fixtureFiles()),
          provider: "stub",
          model: "stub-1",
        });
      },
    };
    const events: GatesEvent[] = [];
    const result = await runPipeline({
      ...base(root, client, passing()),
      onGates: (event) => events.push(event),
    });
    expect(result).toMatchObject({ status: "passed", attempts: 1 });
    expect(requests.length).toBeGreaterThan(0);
    for (const request of requests) {
      expect(request.meta?.stage).toBe("draft");
      expect(request.meta?.attempt).toBe(1);
      expect(request.meta?.promptHash).toMatch(/^[0-9a-f]{64}$/);
    }
    expect(events).toHaveLength(1);
    expect(events[0].attempt).toBe(1);
    expect(events[0].signature).toBe(
      gateSignature([{ gate: "contract", ok: true, message: "fine" }]),
    );
    expect(events[0].gates).toHaveLength(1);
    expect(events[0].ms).toBeGreaterThanOrEqual(0);
  });
  it("registers on a pass when a person has named the pattern", async () => {
    const root = tempRoot();
    cleanups.push(root);
    const client = replayClient([reply(fixtureFiles())]);
    const result = await runPipeline({
      ...base(root, client, passing()),
      pattern: "Bit Manipulation",
    });
    expect(result).toMatchObject({ status: "passed", registered: true });
    expect(readFileSync(path.join(root, "src/demos/index.ts"), "utf8")).toContain(
      "fixtureBits9191,",
    );
  });
  it("tells the model what failed, and takes the second try", async () => {
    const root = tempRoot();
    cleanups.push(root);
    const client = replayClient([reply(fixtureFiles()), reply(fixtureFiles())]);
    let calls = 0;
    const runner: GateRunner = () => {
      calls += 1;
      return calls === 1
        ? {
            ok: false,
            gates: [{ gate: "differential", ok: false, message: "shift on n=6 said 3" }],
          }
        : { ok: true, gates: [{ gate: "contract", ok: true, message: "fine" }] };
    };
    const result = await runPipeline(base(root, client, runner));
    expect(result).toMatchObject({ status: "passed", attempts: 2 });
    expect(client.requests[1]?.prompt).toContain("shift on n=6 said 3");
    expect(readFileSync(path.join(root, "src/demos", FOLDER, "provenance.ts"), "utf8")).toContain(
      "attempts: 2",
    );
  });
  it("gives up after the ceiling, removes everything it made, and never touches the registry", async () => {
    const root = tempRoot();
    cleanups.push(root);
    const before = readFileSync(path.join(root, "src/demos/index.ts"), "utf8");
    const patternsBefore = readFileSync(path.join(root, "src/demos/patterns.ts"), "utf8");
    const golden = path.join(root, "src/demos/__golden__");
    mkdirSync(golden, { recursive: true });
    const client = replayClient([reply(fixtureFiles())]);
    // Stand in for the isolated run's golden recording, so the cleanup has something to remove.
    let tried = 0;
    const runner: GateRunner = (folder) => {
      writeFileSync(path.join(golden, ID + ".shift.trace.json"), "{}");
      tried += 1;
      // A different complaint each time: the model is making progress, so every try is allowed.
      return failing("shift on n=" + String(tried) + " said 3")(folder);
    };
    const replies = [reply(fixtureFiles()), reply(fixtureFiles()), reply(fixtureFiles())];
    const result = await runPipeline({
      ...base(root, replayClient(replies), runner),
      pattern: "Bit Manipulation",
    });
    void client;
    expect(result).toMatchObject({ status: "failed", attempts: 3 });
    expect(existsSync(path.join(root, "src/demos", FOLDER))).toBe(false);
    expect(readdirSync(golden)).toEqual([]);
    expect(readFileSync(path.join(root, "src/demos/index.ts"), "utf8")).toBe(before);
    expect(readFileSync(path.join(root, "src/demos/patterns.ts"), "utf8")).toBe(patternsBefore);
  });
  it("stops early when the same gate fails with the same complaint twice running", async () => {
    const root = tempRoot();
    cleanups.push(root);
    const client = replayClient([
      reply(fixtureFiles()),
      reply(fixtureFiles()),
      reply(fixtureFiles()),
    ]);
    const result = await runPipeline(
      base(root, client, failing("examples: returned a, the example says b")),
    );
    expect(result).toMatchObject({ status: "failed", attempts: 2 });
    expect(client.requests).toHaveLength(2);
    if (result.status === "failed") {
      expect(result.reason).toMatch(/same gate failed with the same complaint/);
      expect(result.reason).toMatch(/not something the model can fix/);
    }
    expect(existsSync(path.join(root, "src/demos", FOLDER))).toBe(false);
  });
  it("spends a try on a reply that is not in file blocks or names a forbidden file, and says why", async () => {
    const root = tempRoot();
    cleanups.push(root);
    const bad = fixtureFiles((files) => {
      files["provenance.ts"] = "export const provenance = {};";
    });
    const client = replayClient(["sorry, here you go", reply(bad), reply(fixtureFiles())]);
    const result = await runPipeline(base(root, client, passing()));
    expect(result).toMatchObject({ status: "passed", attempts: 3 });
    expect(client.requests[1]?.prompt).toContain("FILE: name.ts");
    expect(client.requests[2]?.prompt).toContain("written by the pipeline");
  });
  it("asks one file per call, shows the earlier files, and a cut-off file costs only that file", async () => {
    const root = tempRoot();
    cleanups.push(root);
    const all = fixtureFiles();
    const order = [
      "input.ts",
      "reference.ts",
      "views.ts",
      ...APPROACHES.map((a) => a.id + ".ts"),
      "index.ts",
    ];
    const one = (name: string): string => reply({ [name]: all[name] ?? "" });
    const client = replayClient([...order.map(one)]);
    const result = await runPipeline(base(root, client, passing()));
    expect(result).toMatchObject({ status: "passed", attempts: 1 });
    expect(client.requests).toHaveLength(order.length);
    expect(client.requests[0]?.prompt).toContain("This call writes ONE file: input.ts");
    const last = client.requests[order.length - 1]?.prompt ?? "";
    expect(last).toContain("This call writes ONE file: index.ts");
    expect(last).toContain("=== FILE: input.ts ===");
  });
  it("rejects a change outside the problem's folder, and removes what it wrote", async () => {
    const root = tempRoot();
    cleanups.push(root);
    const client = replayClient([reply(fixtureFiles())]);
    const result = await runPipeline({
      ...base(root, client, passing()),
      changed: (() => {
        let calls = 0;
        return () => {
          calls += 1;
          return calls === 1 ? [] : ["src/components/Player.tsx"];
        };
      })(),
    });
    expect(result).toMatchObject({ status: "failed", attempts: 1 });
    expect(result.status === "failed" && result.reason).toMatch(/outside the problem's folder/);
    expect(existsSync(path.join(root, "src/demos", FOLDER))).toBe(false);
  });
  it("fails loudly when the recording runs out", async () => {
    const root = tempRoot();
    cleanups.push(root);
    await expect(runPipeline({ ...base(root, replayClient([]), passing()) })).rejects.toThrow(
      /no reply number 1/,
    );
  });
});

describe("the pipeline with the real isolated gates", () => {
  const goldens = (): string[] =>
    readdirSync(path.join(ROOT, "src/demos/__golden__")).filter((file) =>
      file.startsWith(ID + "."),
    );
  const cleanReal = (): void => {
    rmSync(path.join(ROOT, "src/demos", FOLDER), { recursive: true, force: true });
    for (const file of goldens())
      rmSync(path.join(ROOT, "src/demos/__golden__", file), { force: true });
  };

  it("passes a good recorded reply through every gate, mutation included", async () => {
    const treeBefore = changedPaths(ROOT).sort();
    try {
      const result = await runPipeline({
        ...base(
          ROOT,
          replayClient([
            reply(
              fixtureFiles((files) => {
                // Deliberately misformatted: the pipeline runs the repo's Prettier
                // on what the model wrote, so the format check stays green.
                files["views.ts"] = (files["views.ts"] ?? "").replace(
                  "export const VIEWS: ViewSpec[] = [",
                  "export const VIEWS: ViewSpec[] =    [",
                );
              }),
            ),
          ]),
          isolatedGates(ROOT),
        ),
        changed: () => changedPaths(ROOT),
      });
      expect(result.status).toBe("passed");
      expect(result.gates).toContain("differential ok");
      expect(result.gates).toContain("mutation ok");
      expect(goldens().length).toBe(2);
      expect(readFileSync(path.join(ROOT, "src/demos", FOLDER, "views.ts"), "utf8")).toContain(
        "export const VIEWS: ViewSpec[] = [",
      );
    } finally {
      cleanReal();
    }
    expect(changedPaths(ROOT).sort()).toEqual(treeBefore);
  }, 120_000);

  it("rejects a plausible but wrong solution, and leaves nothing behind", async () => {
    const treeBefore = changedPaths(ROOT).sort();
    const wrong = fixtureFiles((files) => {
      // The shift approach now counts every bit position, not just the set ones.
      files["shift.ts"] = (files["shift.ts"] ?? "").replace(
        "count = count + bit;",
        "count = count + 1;",
      );
    });
    expect(wrong["shift.ts"]).not.toBe(fixtureFiles()["shift.ts"]);
    try {
      const result = await runPipeline({
        ...base(
          ROOT,
          replayClient([reply(wrong), reply(wrong), reply(wrong)]),
          isolatedGates(ROOT),
        ),
        changed: () => changedPaths(ROOT),
      });
      expect(result.status).toBe("failed");
      expect(result.gates).toMatch(/FAIL/);
      expect(existsSync(path.join(ROOT, "src/demos", FOLDER))).toBe(false);
      expect(goldens()).toEqual([]);
    } finally {
      cleanReal();
    }
    expect(changedPaths(ROOT).sort()).toEqual(treeBefore);
  }, 180_000);
});

describe("the isolated runner keeps keys out", () => {
  it("starts the child with an empty environment", () => {
    const report: GateReport = isolatedGates(ROOT, { timeoutMs: 1 })("nothingHere");
    expect(report.ok).toBe(false);
  });
});

describe("the command line", () => {
  it("does a dry run, sends nothing and creates nothing, unless told the owner said go", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "cli-"));
    cleanups.push(dir);
    const proposal = path.join(dir, "p.json");
    const examples = path.join(dir, "e.json");
    writeFileSync(
      proposal,
      JSON.stringify({
        status: "proposal",
        approaches: [APPROACHES[0]],
        fields: ["n"],
        examples: EXAMPLES,
      }),
    );
    writeFileSync(examples, JSON.stringify(EXAMPLES));
    const run = spawnSync(
      process.execPath,
      [
        "--import",
        "tsx",
        "scripts/generate.ts",
        "run",
        "--number",
        "9192",
        "--title",
        "Dry Bits",
        "--proposal",
        proposal,
        "--pick",
        "clear-lowest",
        "--examples",
        examples,
      ],
      { cwd: ROOT, encoding: "utf8", env: { PATH: process.env.PATH ?? "", NODE_ENV: "test" } },
    );
    expect(run.status).toBe(3);
    expect(run.stdout).toContain("dry run, nothing sent");
    expect(existsSync(path.join(ROOT, "src/demos/dryBits9192"))).toBe(false);
  }, 60_000);
});

describe("delete and generate again", () => {
  function rootWithStructure(): string {
    const root = tempRoot();
    cleanups.push(root);
    cpSync(
      path.join(ROOT, "src", "demos", "structure.test.ts"),
      path.join(root, "src", "demos", "structure.test.ts"),
    );
    return root;
  }
  const registry = (root: string): string[] =>
    ["index.ts", "patterns.ts", "structure.test.ts"].map((name) =>
      // Without Prettier in a throwaway root, only layout may differ.
      readFileSync(path.join(root, "src", "demos", name), "utf8")
        .replace(/\s+/g, "")
        .replace(/,([\]}])/g, "$1"),
    );

  it("registers, deletes everything, and generates the same number again from scratch", async () => {
    const root = rootWithStructure();
    const before = registry(root);
    const first = await runPipeline({
      ...base(root, replayClient([reply(fixtureFiles())]), passing()),
      pattern: "Design",
    });
    expect(first).toMatchObject({ status: "passed", registered: true });
    const afterFirst = registry(root);
    expect(afterFirst.every((text) => text.includes(FOLDER) || text.includes(ID))).toBe(true);

    const found = findRegistered(root, 9191, "");
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ folder: FOLDER, id: ID, pattern: "Design", removable: true });

    // Pretend the gates saved goldens, as the real ones do.
    const goldens = path.join(root, "src", "demos", "__golden__");
    mkdirSync(goldens, { recursive: true });
    writeFileSync(path.join(goldens, ID + ".shift.trace.json"), "{}");
    unregisterProblem(root, { folder: FOLDER, id: ID });
    expect(existsSync(path.join(root, "src", "demos", FOLDER))).toBe(false);
    expect(readdirSync(goldens).filter((name) => name.startsWith(ID))).toEqual([]);
    expect(registry(root)).toEqual(before);
    expect(findRegistered(root, 9191, "")).toEqual([]);

    const second = await runPipeline({
      ...base(root, replayClient([reply(fixtureFiles())]), passing()),
      pattern: "Design",
    });
    expect(second).toMatchObject({ status: "passed", registered: true, attempts: 1 });
    expect(registry(root)).toEqual(afterFirst);
  });

  it("matches by title as well, and never offers the model folder for removal", () => {
    const root = rootWithStructure();
    expect(findRegistered(ROOT, 191, "")[0]).toMatchObject({ removable: false });
    expect(() => unregisterProblem(ROOT, { folder: "numberOf1Bits191", id: "x-1" })).toThrow(
      /the model/,
    );
    void root;
    expect(findRegistered(ROOT, 0, "Number of 1 Bits")[0]?.id).toBe("number-of-1-bits-191");
  });

  it("removes nothing at all when the registry is not the shape it reads", async () => {
    const root = rootWithStructure();
    await runPipeline({
      ...base(root, replayClient([reply(fixtureFiles())]), passing()),
      pattern: "Design",
    });
    const demos = path.join(root, "src", "demos");
    const indexPath = path.join(demos, "index.ts");
    const patternsPath = path.join(demos, "patterns.ts");
    const structurePath = path.join(demos, "structure.test.ts");
    const goldens = path.join(demos, "__golden__");
    mkdirSync(goldens, { recursive: true });
    writeFileSync(path.join(goldens, ID + ".shift.trace.json"), "{}");
    const before = [readFileSync(indexPath, "utf8"), readFileSync(patternsPath, "utf8")];

    // The import line, written the way a formatter would not: the reader stops.
    const importLine = readFileSync(indexPath, "utf8").match(
      new RegExp("^import \\{ demo as " + FOLDER + ' \\} from "\\./' + FOLDER + '";$', "m"),
    )?.[0];
    expect(importLine).toBeTruthy();
    writeFileSync(
      indexPath,
      readFileSync(indexPath, "utf8").replace(
        importLine ?? "",
        "import {demo as " + FOLDER + '} from "./' + FOLDER + '";',
      ),
    );

    expect(() => unregisterProblem(root, { folder: FOLDER, id: ID })).toThrow(
      /is not in the registry|index\.ts/,
    );
    expect(existsSync(path.join(demos, FOLDER))).toBe(true);
    expect(readdirSync(goldens).filter((name) => name.startsWith(ID))).toHaveLength(1);
    expect(readFileSync(patternsPath, "utf8")).toBe(before[1]);
    expect(readFileSync(structurePath, "utf8")).toContain(FOLDER + ": " + FOLDER);

    // The folder map, written in a shape the reader does not know: also a stop.
    writeFileSync(indexPath, before[0]);
    writeFileSync(
      structurePath,
      readFileSync(structurePath, "utf8").replace(
        FOLDER + ": " + FOLDER + ",",
        '"' + FOLDER + '": ' + FOLDER + ",",
      ),
    );
    expect(() => unregisterProblem(root, { folder: FOLDER, id: ID })).toThrow(
      /structure\.test\.ts/,
    );
    expect(existsSync(path.join(demos, FOLDER))).toBe(true);
    expect(readFileSync(indexPath, "utf8")).toBe(before[0]);
  });

  it("removes from a Windows checkout: CRLF files and no separator assumptions", async () => {
    const root = rootWithStructure();
    await runPipeline({
      ...base(root, replayClient([reply(fixtureFiles())]), passing()),
      pattern: "Design",
    });
    const demos = path.join(root, "src", "demos");
    const files = ["index.ts", "patterns.ts", "structure.test.ts"].map((name) =>
      path.join(demos, name),
    );
    for (const file of files) {
      const text = readFileSync(file, "utf8").replace(/\r?\n/g, "\r\n");
      writeFileSync(file, text);
      expect(readFileSync(file, "utf8")).toContain("\r\n");
    }
    unregisterProblem(root, { folder: FOLDER, id: ID });
    expect(existsSync(path.join(demos, FOLDER))).toBe(false);
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      expect(text).not.toContain(FOLDER);
      // Nothing left with a bare line feed: that is what a half-converted file looks like.
      expect(text.replace(/\r\n/g, "")).not.toContain("\n");
    }
  });

  it("removes every registry line whatever the alias is called", async () => {
    const root = rootWithStructure();
    await runPipeline({
      ...base(root, replayClient([reply(fixtureFiles())]), passing()),
      pattern: "Design",
    });
    const demos = path.join(root, "src", "demos");
    const indexPath = path.join(demos, "index.ts");
    const structurePath = path.join(demos, "structure.test.ts");
    // structure.test.ts calls its imports demo<number> while index.ts calls them
    // by folder name. A delete that only knew one shape left the other behind.
    writeFileSync(
      indexPath,
      readFileSync(indexPath, "utf8")
        .replace("demo as " + FOLDER + " }", "demo as demo9191 }")
        .replace("\n  " + FOLDER + ",\n", "\n  demo9191,\n"),
    );
    writeFileSync(
      structurePath,
      readFileSync(structurePath, "utf8")
        .replace("demo as " + FOLDER + " }", "demo as demo9191 }")
        .replace(FOLDER + ": " + FOLDER + ",", FOLDER + ": demo9191,"),
    );
    expect(readFileSync(indexPath, "utf8")).toContain("demo9191,");
    expect(readFileSync(structurePath, "utf8")).toContain(FOLDER + ": demo9191,");

    unregisterProblem(root, { folder: FOLDER, id: ID });
    expect(readFileSync(indexPath, "utf8")).not.toContain(FOLDER);
    expect(readFileSync(indexPath, "utf8")).not.toContain("demo9191");
    expect(readFileSync(structurePath, "utf8")).not.toContain(FOLDER);
    expect(readFileSync(structurePath, "utf8")).not.toContain("demo9191");
    expect(existsSync(path.join(demos, FOLDER))).toBe(false);
  });

  it("puts the registry back when a write cannot finish, so the folder is never orphaned", async () => {
    const root = rootWithStructure();
    await runPipeline({
      ...base(root, replayClient([reply(fixtureFiles())]), passing()),
      pattern: "Design",
    });
    const demos = path.join(root, "src", "demos");
    const indexPath = path.join(demos, "index.ts");
    const patternsPath = path.join(demos, "patterns.ts");
    const before = readFileSync(indexPath, "utf8");
    chmodSync(patternsPath, 0o444);
    try {
      expect(() => unregisterProblem(root, { folder: FOLDER, id: ID })).toThrow();
    } finally {
      chmodSync(patternsPath, 0o644);
    }
    expect(readFileSync(indexPath, "utf8")).toBe(before);
    expect(existsSync(path.join(demos, FOLDER))).toBe(true);
    expect(findRegistered(root, 9191, "")).toHaveLength(1);
  });

  it("the route refuses without the confirmation and removes only after it", async () => {
    const root = rootWithStructure();
    await runPipeline({
      ...base(root, replayClient([reply(fixtureFiles())]), passing()),
      pattern: "Design",
    });
    const handler = createGenerateServer({
      root,
      mode: "replay",
      tiers: [],
      client: () => null,
      secrets: [],
      runGates: passing(),
      changed: () => [],
      patterns: ["Design"],
      today: () => "2026-12-02",
      modelFolder: () => "(example)",
    });
    const call = (route: string, body: unknown) =>
      handler.handle({
        method: "POST",
        path: route,
        headers: { host: "localhost:5173", "x-generate": "1", "content-type": "application/json" },
        body,
        remote: "127.0.0.1",
      });
    const get = (route: string) =>
      handler.handle({
        method: "GET",
        path: route,
        headers: { host: "localhost:5173", "x-generate": "1" },
        body: undefined,
        remote: "127.0.0.1",
      });
    const listed = await call("/registered", { number: 9191, title: "" });
    const matches = (listed.json as { matches: Array<{ removes: string[] }> }).matches;
    expect(matches).toHaveLength(1);
    expect(matches[0]?.removes.join(" ")).toContain("src/demos/" + FOLDER + "/");
    const refused = await call("/remove", { id: ID, confirmRemove: false });
    expect(refused.status).toBe(400);
    expect(existsSync(path.join(root, "src", "demos", FOLDER))).toBe(true);
    const started = await call("/remove", {
      id: ID,
      confirmRemove: true,
      removalId: "removal-test-1",
    });
    expect(started.status).toBe(202);
    expect((started.json as { removalId: string }).removalId).toBe("removal-test-1");
    // The page can reload while this runs, so the outcome is asked for by that id.
    let removal = { state: "running" } as { state: string; error?: string };
    for (let tries = 0; tries < 100 && removal.state === "running"; tries += 1) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      const polled = await get("/removal/removal-test-1");
      expect(polled.status).toBe(200);
      removal = polled.json as { state: string; error?: string };
    }
    expect(removal).toMatchObject({ state: "done" });
    expect(existsSync(path.join(root, "src", "demos", FOLDER))).toBe(false);
    const protectedOne = await call("/remove", { id: "number-of-1-bits-191", confirmRemove: true });
    expect(protectedOne.status).toBe(404);
  });
});

describe("a merge into a folder that already exists", () => {
  const MERGE_APPROACH: ApproachProposal = {
    id: "brute-force-pairs",
    label: "try every pair",
    summary:
      "Two nested loops try every pair of indices and return the first that sums to the target.",
    walk: "The first index holds one value while the second walks the rest of the row.",
    canvas: "array",
    rail: ["scalar"],
    beats: 8,
    state: [
      { name: "nums", kind: "row", view: "array" },
      { name: "outerIndex", kind: "scalar", view: "scalar" },
    ],
  };

  /** 1 as it was before any generated approach: the hash-map folder alone. */
  function mergeRoot(): string {
    const root = tempRoot();
    const dir = path.join(root, "src", "demos", "twoSum1");
    cpSync(path.join(ROOT, "src", "demos", "twoSum1"), dir, { recursive: true });
    rmSync(path.join(dir, "brute-force-pairs.ts"), { force: true });
    const index = readFileSync(path.join(dir, "index.ts"), "utf8")
      .replace(/^import \{ approach as \w+ \} from "\.\/brute-force-pairs";\n/m, "")
      .replace(/approaches: \[[^\]]*\]/, "approaches: [approach]");
    writeFileSync(path.join(dir, "index.ts"), index);
    return root;
  }

  /** A client that keeps every prompt it was given, so a test can read what the model saw. */
  function recorder(replies: string[]): { client: LlmClient; prompts: string[] } {
    const prompts: string[] = [];
    let asked = 0;
    return {
      prompts,
      client: {
        async generate(request) {
          prompts.push(request.prompt);
          const text = replies[Math.min(asked, replies.length - 1)] ?? "";
          asked += 1;
          return { text, provider: "recorded", model: "recorded", finishReason: "stop" };
        },
      },
    };
  }

  const ONE_FILE = reply({
    "brute-force-pairs.ts": 'export const approach = { id: "brute-force-pairs" } as never;\n',
  });

  it("writes the approach file the model returns and registers it in index.ts itself", async () => {
    const root = mergeRoot();
    cleanups.push(root);
    const dir = path.join(root, "src", "demos", "twoSum1");
    const oldSource = readFileSync(path.join(dir, "source.ts"), "utf8");
    const { client, prompts } = recorder([ONE_FILE]);
    let seen: Parameters<GateRunner>[1];
    const gates: GateRunner = (_folder, expect) => {
      seen = expect;
      return { ok: true, gates: [{ gate: "contract", ok: true, message: "fine" }] };
    };
    const result = await runPipeline({
      ...base(root, client, gates),
      problem: { number: 1, title: "Two Sum" },
      approaches: [MERGE_APPROACH],
      examples: [{ input: { numbers: "2, 7, 11, 15", target: "9" }, result: "[0, 1]" }],
      fields: ["nums", "target"],
      mode: "merge",
    });
    expect(result).toMatchObject({ status: "passed", attempts: 1 });
    expect(result.status === "passed" && result.files).toContain("brute-force-pairs.ts");
    const index = readFileSync(path.join(dir, "index.ts"), "utf8");
    expect(index).toContain('import { approach as bruteForcePairs } from "./brute-force-pairs";');
    expect(index).toContain("approaches: [approach, bruteForcePairs]");
    expect(index).toContain('name: "numbers"');
    expect(readFileSync(path.join(dir, "source.ts"), "utf8")).toBe(oldSource);
    const provenance = readFileSync(path.join(dir, "provenance.ts"), "utf8");
    expect(provenance).toContain('{ id: "hash-map"');
    expect(provenance).toContain('{ id: "brute-force-pairs"');
    // The folder's own field names are the truth, not the proposal's.
    expect(seen?.fields).toEqual(["numbers", "target"]);
    expect(prompts[0]).toContain("parseNumbers(values.numbers");
    expect(prompts[0]).toContain("Start from this file");
    expect(prompts[0]).toContain("export const STATE: StateEntry[] = [");
    expect(prompts[0]).toContain('{ name: "outerIndex", kind: "scalar", view: "outerIndex" }');
  });
});
