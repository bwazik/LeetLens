/**
 * What the model may write, and the checks on it before anything touches disk.
 *
 * The model returns files by name. Names are an allowlist, content has a size cap,
 * and imports are limited to the folder itself and the app's own lib. The files
 * run later only inside an isolated child process, so these checks are the first of
 * two walls, not the only one.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

/** Files the pipeline writes itself, never the model. */
export const RESERVED = ["provenance.ts", "examples.ts"];

/** Files every problem folder must have from the model. */
export const REQUIRED = ["index.ts", "input.ts", "reference.ts", "views.ts"];

export const MAX_FILES = 12;
export const MAX_BYTES = 40_000;

export const FILE_START = (name: string): string => "=== FILE: " + name + " ===";
export const FILE_END = "=== END FILE ===";

/** The reply format, written out: the inverse of `parseFileBlocks`. Used by fixtures and replays. */
export function formatFileBlocks(files: Record<string, string>): string {
  return Object.entries(files)
    .map(([name, code]) => FILE_START(name) + "\n" + code.replace(/\s+$/, "") + "\n" + FILE_END)
    .join("\n\n");
}

const HEADER = /^=== FILE: ([^\s=]+) ===\s*$/;

/** Take off one ``` fence that wraps a whole file body, if the model added it. */
function unfence(lines: string[]): string[] {
  const first = lines[0]?.trim() ?? "";
  const last = lines[lines.length - 1]?.trim() ?? "";
  if (/^```[A-Za-z]*$/.test(first) && last === "```" && lines.length >= 2)
    return lines.slice(1, -1);
  return lines;
}

export interface ParsedReply {
  files: Record<string, string>;
  /** Why the reply cannot be used, empty when it can. */
  problems: string[];
}

/**
 * Files come back as plain blocks, not as strings inside JSON:
 *
 *   === FILE: index.ts ===
 *   ...code exactly as it should be saved...
 *   === END FILE ===
 *
 * Code needs no escaping this way. Text outside the blocks is ignored, and a block
 * that never closes means the reply was cut off.
 */
export function parseFileBlocks(text: string): ParsedReply {
  const files: Record<string, string> = {};
  const problems: string[] = [];
  let name: string | null = null;
  let body: string[] = [];
  const close = (): void => {
    if (name === null) return;
    const lines = unfence(body);
    files[name] = lines.join("\n").replace(/\s+$/, "") + "\n";
    name = null;
    body = [];
  };
  for (const line of text.split(/\r?\n/)) {
    const header = HEADER.exec(line);
    if (name === null) {
      if (header) {
        const next = header[1] ?? "";
        if (next in files) problems.push("the file " + next + " appears twice");
        name = next;
      }
      continue;
    }
    if (line.trim() === FILE_END) {
      close();
    } else if (header) {
      problems.push("the block for " + name + " has no " + FILE_END + " line");
      close();
      name = header[1] ?? "";
    } else {
      body.push(line);
    }
  }
  if (name !== null) {
    problems.push(
      "the reply stops inside " + name + " with no " + FILE_END + " line, so it was cut off",
    );
  }
  if (Object.keys(files).length === 0 && problems.length === 0) {
    problems.push("the reply has no `" + FILE_START("name.ts") + "` blocks");
  }
  return { files, problems };
}

const NAME = /^[a-z][A-Za-z0-9-]*\.ts$/;
const IMPORT = /(?:^|\n)\s*import\b[^;]*?\bfrom\s+["']([^"']+)["']|\bimport\s*\(|\brequire\s*\(/g;
const FORBIDDEN_AT =
  /\b(?:eval|Function|XMLHttpRequest|WebSocket|fetch|process|child_process|globalThis|require)\b\s*[(.[]/;

/** Reasons the reply is refused; empty when it may be written. */
export function checkFiles(files: Record<string, string>, approachIds: string[]): string[] {
  const problems: string[] = [];
  const names = Object.keys(files);
  if (names.length > MAX_FILES) problems.push("too many files: " + String(names.length));
  for (const name of names) {
    if (!NAME.test(name)) {
      problems.push(
        JSON.stringify(name) +
          " is not an allowed file name; use a name like index.ts or clear-lowest.ts: letters, digits and - only, ending in .ts",
      );
    }
    if (RESERVED.includes(name)) problems.push(name + " is written by the pipeline, not the model");
    const content = files[name] ?? "";
    if (content.length > MAX_BYTES)
      problems.push(
        name +
          " is " +
          String(content.length) +
          " characters, over the " +
          String(MAX_BYTES) +
          " limit; split it or cut it",
      );
    const banned = FORBIDDEN_AT.exec(content);
    if (banned) {
      const line = content.slice(0, banned.index).split("\n").length;
      problems.push(
        name +
          " line " +
          String(line) +
          " uses `" +
          (banned[0] ?? "").trim() +
          "`, which is not allowed (no eval, Function, fetch, process, require, globalThis, WebSocket or XMLHttpRequest)",
      );
    }
    for (const match of content.matchAll(IMPORT)) {
      const from = match[1];
      if (from === undefined) {
        problems.push(
          name + " has a dynamic import() or require(); use plain `import ... from` lines",
        );
      } else if (!(from.startsWith("./") || from.startsWith("../../lib/"))) {
        problems.push(
          name +
            " imports " +
            JSON.stringify(from) +
            ", which is not allowed; import only from ./file in this folder or ../../lib/...",
        );
      }
    }
  }
  for (const need of [...REQUIRED, ...approachIds.map((id) => id + ".ts")]) {
    if (!(need in files))
      problems.push("the reply has no block for " + need + ", which is required");
  }
  return problems;
}

/** Write a checked reply into the problem folder, replacing what a failed try left. */
export function writeFiles(dir: string, files: Record<string, string>): void {
  const keep = new Set(RESERVED);
  const resolved = path.resolve(dir);
  for (const name of Object.keys(files)) {
    const target = path.resolve(resolved, name);
    if (path.dirname(target) !== resolved || keep.has(name)) {
      throw new Error("refusing to write " + name + " outside the problem folder");
    }
  }
  mkdirSync(resolved, { recursive: true });
  for (const [name, content] of Object.entries(files))
    writeFileSync(path.join(resolved, name), content);
}

/** Remove every model-written file from a folder, keeping the pipeline's own. */
export function clearModelFiles(dir: string, names: string[]): void {
  for (const name of names) {
    if (NAME.test(name) && !RESERVED.includes(name)) rmSync(path.join(dir, name), { force: true });
  }
}
