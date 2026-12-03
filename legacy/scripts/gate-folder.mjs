#!/usr/bin/env node
/**
 * Run every gate, and the mutation check, on one problem folder that is not in
 * the registry yet. This is the isolated half of the generator: the parent starts
 * it as a child process with an empty environment and a time limit, because the
 * folder it loads was written by a model and its modules run when they are imported.
 *
 *   node scripts/gate-folder.mjs <folder> [--record]
 *
 * `--record` writes the golden trace and listing files for the folder's own id
 * first, the way `UPDATE_GOLDEN=1` does for a registered problem. Prints one JSON
 * object on the last line of stdout.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { createServer } from "vite";

const folder = process.argv[2];
const record = process.argv.includes("--record");
const flagValue = (name) =>
  process.argv.find((arg) => arg.startsWith("--" + name + "="))?.slice(name.length + 3);
const expectedId = flagValue("id");
const expectedApproaches = (flagValue("approaches") ?? "").split(",").filter(Boolean);
const expectedFields = (flagValue("fields") ?? "").split(",").filter(Boolean);
/** The state the proposal promised, per approach: what every generated demo must draw. */
const stateFlag = flagValue("state");
const expectedState = stateFlag ? JSON.parse(stateFlag) : undefined;
if (!folder || !/^[A-Za-z][A-Za-z0-9]*$/.test(folder)) {
  console.error("usage: node scripts/gate-folder.mjs <folder> [--record]");
  process.exit(2);
}

/** Where a throw came from: the first frame inside the model's folder, with that source line. */
function describeThrow(error, folderName) {
  const text = String(error && error.message ? error.message : error).slice(0, 400);
  const stack = String((error && error.stack) || "");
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
async function lintGate(folderName) {
  try {
    const { ESLint } = await import("eslint");
    const eslint = new ESLint();
    const results = await eslint.lintFiles([join("src", "demos", folderName, "*.ts")]);
    const found = [];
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
function typecheckGate(folderName) {
  const run = spawnSync("npx", ["tsc", "--noEmit", "--pretty", "false"], {
    cwd: process.cwd(),
    encoding: "utf8",
    timeout: 90000,
  });
  const prefix = "src/demos/" + folderName + "/";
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

const server = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "silent",
});
try {
  const { demo: spec } = await server.ssrLoadModule("/src/demos/" + folder + "/index.ts");
  const { checkShape } = await server.ssrLoadModule("/scripts/generate/shape.ts");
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
      await server.close();
      process.exit(0);
    }
  }
  const { initialValues } = await server.ssrLoadModule("/src/lib/demo.ts");
  const { TRACE_SCHEMA } = await server.ssrLoadModule("/src/lib/trace/index.ts");
  const { runGates } = await server.ssrLoadModule("/scripts/gates-core.ts");
  const { mutationGate } = await server.ssrLoadModule("/scripts/generate/mutate.ts");

  if (record) {
    const dir = join(process.cwd(), "src", "demos", "__golden__");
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
      const code = plan.display ? plan.display.code : plan.code;
      writeFileSync(base + ".display.txt", code.join("\n") + "\n");
    }
  }

  const gates = [
    ...runGates(spec, { requireState: Boolean(expectedId), expectState: expectedState }),
    mutationGate(spec),
  ];
  if (expectedId) gates.push(await lintGate(folder), typecheckGate(folder));
  const failed = gates.filter((gate) => !gate.ok);
  console.log(JSON.stringify({ id: spec.id, gates, ok: failed.length === 0 }));
} catch (error) {
  try {
    if (error instanceof Error) server.ssrFixStacktrace(error);
  } catch {
    // keep the raw stack
  }
  console.log(
    JSON.stringify({
      id: null,
      ok: false,
      gates: [
        {
          gate: "load",
          ok: false,
          message: describeThrow(error, folder),
        },
      ],
    }),
  );
} finally {
  await server.close();
}
process.exit(0);
