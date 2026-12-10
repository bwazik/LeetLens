#!/usr/bin/env tsx
/**
 * Run every gate, and the mutation check, on one problem folder that is not in
 * the registry yet. This is the isolated half of the generator: the parent starts
 * it as a child process with an empty environment and a time limit, because the
 * folder it loads was written by a model and its modules run when they are imported.
 *
 *   npm run gates:folder -- <folder> [--record]
 *   npm run gates:folder -- <path/to/scratch-folder> [--record]
 *
 * A bare name means `src/demos/<name>` (the legacy registry layout); a path
 * (containing a separator, or starting with `.`) is a scratch authoring
 * folder anywhere under the repo — the publish flow's input, since demo
 * folders no longer live in `src/demos/`.
 *
 * `--record` writes the golden trace for the folder's own id first, the way
 * `UPDATE_GOLDEN=1` does for a registered problem. Prints one JSON object on the
 * last line of stdout.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { initialValues, type DemoSpec } from "../src/lib/demo";
import { TRACE_SCHEMA } from "../src/lib/trace/index";
import { runGates } from "./gates-core";
import { mutationGate } from "./generate/mutate";
import { checkShape } from "./generate/shape";

const rawFolder = process.argv[2] ?? "";
const pathMode = rawFolder.includes("/") || rawFolder.includes("\\") || rawFolder.startsWith(".");
const folder = pathMode ? (rawFolder.split(/[\\/]/).filter(Boolean).pop() ?? "") : rawFolder;
const folderAbs = pathMode
  ? join(process.cwd(), rawFolder)
  : join(process.cwd(), "src", "demos", rawFolder);
const record = process.argv.includes("--record");
const flagValue = (name: string) =>
  process.argv.find((arg) => arg.startsWith("--" + name + "="))?.slice(name.length + 3);
const expectedId = flagValue("id");
const expectedApproaches = (flagValue("approaches") ?? "").split(",").filter(Boolean);
const expectedFields = (flagValue("fields") ?? "").split(",").filter(Boolean);
/** The state the proposal promised, per approach: what every generated demo must draw. */
const stateFlag = flagValue("state");
const expectedState = stateFlag ? JSON.parse(stateFlag) : undefined;
/** Approaches the folder already had: a merge does not hold them to the state rules. */
const exempt = (flagValue("exempt") ?? "").split(",").filter(Boolean);
if (!folder || !/^[A-Za-z][A-Za-z0-9]*$/.test(folder)) {
  console.error("usage: npm run gates:folder -- <folder-or-path> [--record]");
  process.exit(2);
}

/** Where a throw came from: the first frame inside the model's folder, with that source line. */
function describeThrow(error: unknown, folderName: string): string {
  const text = String(error && (error as Error).message ? (error as Error).message : error).slice(
    0,
    400,
  );
  const stack = String((error && (error as Error).stack) || "");
  const marker = "/src/demos/" + folderName + "/";
  let where = "";
  for (const line of stack.split("\n")) {
    const at = line.indexOf(marker);
    if (at < 0) continue;
    const m = /([A-Za-z0-9_-]+\.ts):(\d+)(?::\d+)?/.exec(line.slice(at + marker.length - 1));
    if (!m) continue;
    const file = join(process.cwd(), "src", "demos", folderName, m[1]);
    let code = "";
    try {
      code = readFileSync(file, "utf8").split("\n")[Number(m[2]) - 1] ?? "";
    } catch {
      code = "";
    }
    where =
      " It threw at " +
      m[1] +
      " line " +
      m[2] +
      (code.trim() ? ": `" + code.trim().slice(0, 160) + "`" : "") +
      ".";
    break;
  }
  const hint = /is not a function|of undefined|of null|is not iterable/.test(text)
    ? " A typed field arrives as a plain string in `values`; parse it in input.ts into a real array or number before any approach uses it, and check every value's type before calling .join, .map or indexing on it."
    : "";
  return (
    "loading or running the folder threw: " +
    text +
    "." +
    (where ||
      " No frame is inside this folder, so check each import path and each name imported from another file.") +
    hint +
    " Files must only export: nothing may run at import time."
  );
}

/** The repo's own lint rules apply to what the model writes, so a lint error fails the folder here. */
async function lintGate(dir: string) {
  try {
    const { ESLint } = await import("eslint");
    const eslint = new ESLint();
    const results = await eslint.lintFiles([join(dir, "*.ts")]);
    const found: string[] = [];
    for (const result of results) {
      for (const m of result.messages) {
        if (m.severity !== 2) continue;
        found.push(
          result.filePath.split(/[\\/]/).pop() +
            " line " +
            m.line +
            ": " +
            m.message +
            " (" +
            (m.ruleId ?? "parse") +
            ")",
        );
      }
    }
    if (found.length === 0) return { gate: "lint", ok: true, message: "" };
    return {
      gate: "lint",
      ok: false,
      message:
        "the repo's lint rules reject " +
        String(found.length) +
        " thing(s): " +
        found.slice(0, 4).join("; ") +
        ". Fix each one exactly where it says",
    };
  } catch {
    return { gate: "lint", ok: true, message: "lint unavailable" };
  }
}

/** The repo runs `tsc --noEmit`; a type error in the model's folder fails it here the same way. */
function typecheckGate(prefixPath: string) {
  const run = spawnSync("npx", ["tsc", "--noEmit", "--pretty", "false"], {
    cwd: process.cwd(),
    encoding: "utf8",
    timeout: 90000,
  });
  const prefix = prefixPath;
  const mine = String(run.stdout || "")
    .split("\n")
    .filter((line) => line.startsWith(prefix))
    .map((line) => line.slice(prefix.length).replace(/\((\d+),\d+\): error TS\d+: /, " line $1: "));
  if (run.error && mine.length === 0) {
    return { gate: "typecheck", ok: true, message: "typecheck unavailable" };
  }
  if (mine.length === 0) return { gate: "typecheck", ok: true, message: "" };
  return {
    gate: "typecheck",
    ok: false,
    message:
      "TypeScript rejects " +
      String(mine.length) +
      " thing(s): " +
      mine.slice(0, 4).join("; ") +
      ". Fix each one where it says; the types come from the files it imports (../../lib/plan has the view shapes)",
  };
}

async function main() {
  try {
    const modulePath = pathToFileURL(join(folderAbs, "index.ts")).href;
    const { demo: spec } = (await import(modulePath)) as { demo: DemoSpec };
    if (!spec) {
      console.log(
        JSON.stringify({
          id: null,
          ok: false,
          gates: [
            {
              gate: "shape",
              ok: false,
              message: "the folder must export `export const demo` from its index.ts",
            },
          ],
        }),
      );
      process.exit(0);
    }

    if (expectedId) {
      const problems = checkShape(spec, {
        id: expectedId,
        approaches: expectedApproaches,
        fields: expectedFields,
      });
      if (problems.length > 0) {
        console.log(
          JSON.stringify({
            id: null,
            ok: false,
            gates: [
              {
                gate: "shape",
                ok: false,
                message:
                  problems.slice(0, 4).join("; ") +
                  (problems.length > 4 ? " (+" + String(problems.length - 4) + " more)" : ""),
              },
            ],
          }),
        );
        // The folder is not what was asked for: nothing after this means anything, and
        // recording goldens for it would write files for the wrong problem.
        process.exit(0);
      }
    }

    if (record) {
      const dir = pathMode
        ? join(folderAbs, "__golden__")
        : join(process.cwd(), "src", "demos", "__golden__");
      mkdirSync(dir, { recursive: true });
      const values = initialValues(spec);
      for (const approach of spec.approaches) {
        const plan = approach.build(values);
        const base = join(dir, spec.id + "." + approach.id);
        const golden = {
          schema: TRACE_SCHEMA,
          demo: plan.id,
          input: plan.input,
          result: plan.result,
          steps: plan.steps,
        };
        writeFileSync(base + ".trace.json", JSON.stringify(golden, null, 2) + "\n");
      }
    }

    const gates = [
      ...runGates(spec, {
        requireState: Boolean(expectedId) || pathMode,
        expectState: expectedState,
        exempt,
        goldenDir: pathMode ? join(folderAbs, "__golden__") : undefined,
      }),
      mutationGate(spec),
    ];
    if (expectedId || pathMode) {
      const prefix = pathMode
        ? rawFolder.split(/[\\/]/).join("/") + "/"
        : "src/demos/" + folder + "/";
      gates.push(await lintGate(folderAbs), typecheckGate(prefix));
    }
    const failed = gates.filter((gate) => !gate.ok);
    console.log(JSON.stringify({ id: spec.id, gates, ok: failed.length === 0 }));
  } catch (error) {
    console.log(
      JSON.stringify({
        id: null,
        ok: false,
        gates: [{ gate: "load", ok: false, message: describeThrow(error, folder) }],
      }),
    );
  }
  process.exit(0);
}

void main();
