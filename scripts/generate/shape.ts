/**
 * The first check on a model-written folder, before any gate runs it: is it the
 * shape the app expects? Each complaint names the exact thing, because a bare
 * TypeError from deep in a gate tells the model nothing it can act on.
 */
const STEP = /^\s*\/\/\s*@step\s+([A-Za-z0-9_-]+)(?:\s+if\s+(.+?))?\s*$/;

export interface Expected {
  id: string;
  approaches: string[];
  fields: string[];
}

function isFn(value: unknown): boolean {
  return typeof value === "function";
}

export function checkShape(spec: unknown, expected: Expected): string[] {
  const problems: string[] = [];
  if (spec === null || typeof spec !== "object") {
    return ["index.ts must `export const demo: DemoSpec = { ... }`; no `demo` export was found"];
  }
  const demo = spec as Record<string, unknown>;
  if (demo.id !== expected.id) {
    problems.push(
      "demo.id is " +
        JSON.stringify(demo.id) +
        " but must be exactly " +
        JSON.stringify(expected.id),
    );
  }
  if (typeof demo.label !== "string") problems.push("demo.label must be a string");
  if (!Array.isArray(demo.fields)) {
    problems.push("demo.fields must be an array of { name, label, hint, value, placeholder }");
  } else {
    const names = demo.fields.map((field) => String((field as { name?: unknown }).name));
    if (names.join(",") !== expected.fields.join(",")) {
      problems.push(
        "demo.fields are named " +
          (names.join(", ") || "nothing") +
          " but must be exactly " +
          expected.fields.join(", "),
      );
    }
  }
  if (!Array.isArray(demo.approaches) || demo.approaches.length === 0) {
    problems.push("demo.approaches must list the approaches, in the order given");
    return problems;
  }
  const ids = demo.approaches.map((approach) => String((approach as { id?: unknown }).id));
  if (ids.join(",") !== expected.approaches.join(",")) {
    problems.push(
      "demo.approaches have the ids " +
        ids.join(", ") +
        " but must be exactly, in this order: " +
        expected.approaches.join(", "),
    );
  }
  if (!ids.includes(String(demo.defaultApproach))) {
    problems.push(
      "demo.defaultApproach is " +
        JSON.stringify(demo.defaultApproach) +
        ", which is not one of the approach ids",
    );
  }
  if (demo.provenance === undefined)
    problems.push("demo.provenance is missing; import it from ./provenance");
  if (!Array.isArray(demo.examples) || demo.examples.length === 0) {
    problems.push("demo.examples is missing; import it from ./examples");
  }
  if (!isFn(demo.randomValues))
    problems.push("demo.randomValues is missing; export it from input.ts and pass it");
  if (!isFn(demo.checkReference))
    problems.push("demo.checkReference is missing; export it from reference.ts and pass it");

  for (const raw of demo.approaches) {
    const approach = raw as Record<string, unknown>;
    const id = String(approach.id);
    for (const key of ["label", "summary"]) {
      if (typeof approach[key] !== "string") problems.push(id + ": " + key + " must be a string");
    }
    if (!isFn(approach.build)) problems.push(id + ": build must be a function (values) => Plan");
    if (!isFn(approach.setup))
      problems.push(id + ": setup must be a function (values) => { args, context, format }");
    const run = approach.run as Record<string, unknown> | undefined;
    if (!run || typeof run.source !== "string" || typeof run.entry !== "string") {
      problems.push(
        id + ": run must be { source, entry, watch, notes } with source and entry as strings",
      );
      continue;
    }
    if (!Array.isArray(run.watch)) problems.push(id + ": run.watch must be the WATCH array");
    if (run.notes === null || typeof run.notes !== "object") {
      problems.push(id + ": run.notes must be the NOTES object");
      continue;
    }
    const notes = run.notes as Record<string, unknown>;
    if (!new RegExp("function\\s+" + run.entry + "\\b").test(run.source)) {
      problems.push(id + ": SOURCE declares no `function " + run.entry + "`, which ENTRY names");
    }
    const keys: string[] = [];
    run.source.split("\n").forEach((line, index) => {
      const match = STEP.exec(line);
      if (match) {
        keys.push(match[1] ?? "");
      } else if (/^\s*\/\/\s*@step/.test(line)) {
        problems.push(
          id +
            ": line " +
            String(index + 1) +
            " of SOURCE, `" +
            line.trim() +
            "`, is not a beat; write `// @step key` or `// @step key if <expression>` with a key of letters, digits, - or _",
        );
      }
    });
    if (keys.length === 0)
      problems.push(id + ": SOURCE has no `// @step key` lines, so there are no beats");
    for (const key of new Set(keys)) {
      if (typeof notes[key] !== "string") {
        problems.push(
          id +
            ": SOURCE has `// @step " +
            key +
            "` but NOTES has no entry " +
            JSON.stringify(key) +
            " (NOTES has: " +
            (Object.keys(notes).join(", ") || "nothing") +
            ")",
        );
      }
    }
  }
  return problems;
}
