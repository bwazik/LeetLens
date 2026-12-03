/**
 * The write reply, on hand-made fixtures of the shapes that break a JSON contract.
 * The first run on a real problem failed with "Unterminated string in JSON"; the
 * raw body was not kept, so these stand in for the likely shapes. No model is called.
 */
import { mkdtempSync, readFileSync, readdirSync, rmSync, mkdirSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { replayClient } from "../llm/replay";
import type { LlmClient } from "../llm/types";
import { FILE_END, FILE_START, formatFileBlocks, parseFileBlocks } from "./files";
import { runPipeline } from "./pipeline";

const CODE = [
  "const SOURCE = `",
  "// @step start",
  'let s = "a \\"quoted\\" word";',
  "let t = 'it\\'s';",
  'const re = /"[^"]*"/;',
  "`;",
  "export const note = `value is ${1 + 1}`;",
].join("\n");

describe("parseFileBlocks", () => {
  it("keeps quotes, backticks, backslashes and template literals exactly as written", () => {
    const { files, problems } = parseFileBlocks(formatFileBlocks({ "a.ts": CODE }));
    expect(problems).toEqual([]);
    expect(files["a.ts"]).toBe(CODE + "\n");
  });

  it("ignores talk around the blocks and a fence the model wrapped round a file", () => {
    const text = [
      "Here are the files.",
      FILE_START("a.ts"),
      "```ts",
      "export const a = 1;",
      "```",
      FILE_END,
      "Hope that helps.",
    ].join("\n");
    expect(parseFileBlocks(text)).toEqual({
      files: { "a.ts": "export const a = 1;\n" },
      problems: [],
    });
  });

  it("calls a reply cut off mid-file truncated, and does not keep the partial file", () => {
    const text =
      formatFileBlocks({ "a.ts": "export const a = 1;" }) +
      "\n" +
      FILE_START("b.ts") +
      '\nconst s = "half a stri';
    const out = parseFileBlocks(text);
    expect(out.problems.join(" ")).toMatch(/stops inside b\.ts .* cut off/);
    expect(Object.keys(out.files)).toEqual(["a.ts"]);
  });

  it("names a missing end line when the next file starts", () => {
    const text = [FILE_START("a.ts"), "x", FILE_START("b.ts"), "y", FILE_END].join("\n");
    expect(parseFileBlocks(text).problems.join(" ")).toMatch(/a\.ts has no/);
  });

  it("rejects a repeated file and a reply with no blocks", () => {
    const twice = formatFileBlocks({ "a.ts": "1" }) + "\n" + formatFileBlocks({ "a.ts": "2" });
    expect(parseFileBlocks(twice).problems.join(" ")).toMatch(/appears twice/);
    expect(parseFileBlocks("just prose").problems.join(" ")).toMatch(/no `=== FILE/);
  });

  it("explains an old-style JSON reply that was truncated mid-string, or has an unescaped quote", () => {
    const truncated =
      '{"files":{"index.ts":"import { x } from \\"./x\\";\\nexport const a = \\"half';
    const unescaped = '{"files":{"index.ts":"const s = "oops";\\n"}}';
    for (const text of [truncated, unescaped]) {
      const out = parseFileBlocks(text);
      expect(Object.keys(out.files)).toEqual([]);
      expect(out.problems.join(" ")).toMatch(/no `=== FILE/);
    }
  });
});

const ROOT = process.cwd();
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function tempRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), "reply-"));
  dirs.push(root);
  mkdirSync(path.join(root, "src", "demos"), { recursive: true });
  for (const name of ["index.ts", "patterns.ts"])
    cpSync(path.join(ROOT, "src", "demos", name), path.join(root, "src", "demos", name));
  return root;
}

function run(root: string, client: LlmClient) {
  return runPipeline({
    root,
    client,
    runGates: () => ({ ok: true, gates: [] }),
    problem: { number: 9191, title: "Fixture Bits" },
    approaches: [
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
          { name: "n", kind: "scalar", view: "scalar" },
        ],
      },
    ],
    examples: [{ input: { n: "11" }, result: "3" }],
    fields: ["n"],
    modelFolder: "(example)",
    today: "2026-12-02",
    changed: () => [],
    captureDir: path.join(root, ".generate-debug"),
  });
}

describe("a failing write reply", () => {
  it("keeps every raw reply, tells the model it was cut off, and names where they are saved", async () => {
    const cut =
      formatFileBlocks({ "index.ts": "export {};" }) +
      "\n" +
      FILE_START("input.ts") +
      '\nlet s = "half';
    const seen: string[] = [];
    const client: LlmClient = {
      generate(request) {
        seen.push(request.prompt);
        return Promise.resolve({
          text: cut,
          provider: "opencode",
          model: "claude-haiku-5-5",
          finishReason: "length",
          usage: { input: 10, output: 16000 },
        });
      },
    };
    const root = tempRoot();
    const result = await run(root, client);
    expect(result.status).toBe("failed");
    if (result.status !== "failed") return;
    expect(result.reason).toMatch(/\.generate-debug\//);
    expect(result.reason).toMatch(/length limit/);
    expect(seen[1]).toMatch(/length limit/);
    const saved = readdirSync(path.join(root, ".generate-debug")).sort();
    expect(saved).toEqual([
      "fixture-bits-9191-try1.txt",
      "fixture-bits-9191-try2.txt",
      "fixture-bits-9191-try3.txt",
    ]);
    const body = readFileSync(path.join(root, ".generate-debug", saved[0] ?? ""), "utf8");
    expect(body).toMatch(/finish_reason: length/);
    expect(body).toMatch(/max_tokens_sent: 16000/);
    expect(body).toContain('let s = "half');
  });

  it("says what was wrong with a reply that is not in blocks", async () => {
    const root = tempRoot();
    const result = await run(
      root,
      replayClient(['{"files":{"index.ts":"const s = "oops";"}}', "x", "y"]),
    );
    expect(result.status === "failed" && result.reason).toMatch(/no `=== FILE/);
  });
});
