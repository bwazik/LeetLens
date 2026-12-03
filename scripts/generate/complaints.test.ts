/**
 * Every way a model-written demo can fail a check, and what the complaint says.
 * Each case plants one fault in a real problem and asserts the message names the
 * exact thing to change, so a model reading only that text can fix it. No model is
 * called.
 */
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PROBLEMS } from "../../src/demos";
import type { DemoSpec } from "../../src/lib/demo";
import { MAX_BYTES, checkFiles } from "./files";
import { isolatedGates } from "./isolated";
import { mutationGate } from "./mutate";
import { registerProblem } from "./register";
import { checkShape } from "./shape";
import { writeRules } from "./write";
import { runGates } from "../gates-core";

const SPEC = PROBLEMS.find((p) => p.id === "number-of-1-bits-191") as DemoSpec;
const FIRST = SPEC.approaches[0];
const ID = FIRST.id;

/** The spec with every plan the first approach builds passed through `edit`. */
function withPlan(
  edit: (plan: ReturnType<typeof FIRST.build>) => ReturnType<typeof FIRST.build>,
): DemoSpec {
  return {
    ...SPEC,
    approaches: [{ ...FIRST, build: (values) => edit(FIRST.build(values)) }],
  };
}
const message = (spec: DemoSpec, gate: string, options = {}): string =>
  runGates(spec, { samples: 2, ...options }).find((g) => g.gate === gate)?.message ?? "";

describe("contract", () => {
  it("names the unfilled placeholder, its note key and what WATCH declares", () => {
    const text = message(
      withPlan((plan) => ({
        ...plan,
        steps: plan.steps.map((s) => ({ ...s, note: s.note + " {stackTop}" })),
      })),
      "contract",
    );
    expect(text).toContain("{stackTop} is not a name in WATCH");
    expect(text).toMatch(/the note for "open"/);
    expect(text).toContain("declares only: ");
  });

  it("names the beat whose line no C# line mirrors", () => {
    const text = message(
      withPlan((plan) => {
        const code = plan.display ? plan.display.code : plan.code;
        return {
          ...plan,
          display: {
            language: "C#",
            declaration: "const CSHARP = [",
            code: code.map((line) => line.replace(/\s*\/\/ @js:\d+/, "")),
          },
        };
      }),
      "contract",
    );
    expect(text).toMatch(
      /the beat "[a-z-]+" runs line \d+ of the JavaScript, but no line of the C# listing ends with `\/\/ @js:\d+`/,
    );
  });

  it("names the view and the WATCH entry that is missing", () => {
    const text = message(
      withPlan((plan) => ({
        ...plan,
        views: plan.views.map((v, i) => (i === 1 ? { ...v, source: "ghostValue" } : v)),
      })),
      "contract",
    );
    expect(text).toContain('the view "n"');
    expect(text).toContain('reads "ghostValue"');
    expect(text).toContain('{ name: "ghostValue", expr: "..." }');
  });

  it("says how many beats there were, the band, and which way to go", () => {
    const few = message(
      withPlan((plan) => ({ ...plan, steps: plan.steps.slice(0, 2) })),
      "contract",
    );
    expect(few).toMatch(/2 beats on the default input, outside 5-16\. Add beats/);
    const many = message(
      withPlan((plan) => ({
        ...plan,
        steps: [...plan.steps, ...plan.steps, ...plan.steps, ...plan.steps],
      })),
      "contract",
    );
    expect(many).toMatch(/outside 5-16\. Merge beats/);
  });

  it("names a view that is not placed, and a third panel", () => {
    const unplaced = message(
      withPlan((plan) => ({
        ...plan,
        layout: { canvas: plan.layout?.canvas ?? "", panels: [] },
      })),
      "contract",
    );
    expect(unplaced).toMatch(
      /the view "(n|count)" is declared in VIEWS but is neither the LAYOUT canvas nor in a panel/,
    );
    const panels = message(
      withPlan((plan) => ({
        ...plan,
        layout: {
          canvas: plan.layout?.canvas ?? "",
          panels: [
            { id: "a", views: ["n"] },
            { id: "b", views: ["count"] },
            { id: "c", views: [] },
          ],
        },
      })),
      "contract",
    );
    expect(panels).toContain("LAYOUT has 3 panels under the canvas, the limit is 2");
  });

  it("names the beat whose line is outside the listing, and one that highlights no line", () => {
    const out = message(
      withPlan((plan) => ({ ...plan, steps: plan.steps.map((s) => ({ ...s, line: 999 })) })),
      "contract",
    );
    expect(out).toMatch(/the beat "open" points at line 999 but the listing has \d+ lines/);
    const none = message(
      withPlan((plan) => ({ ...plan, steps: plan.steps.map((s) => ({ ...s, line: 0 })) })),
      "contract",
    );
    expect(none).toMatch(/the beat "open" points at line 0/);
  });
});

describe("markers", () => {
  it("names the marker, what it highlights, and where it belongs", () => {
    // A beat written inside an object literal: the marker's statement is the `let`, not the property.
    const source = FIRST.run.source.replace(
      "  let count = 0;",
      "  let count = {\n    a: 1,\n    // @step probe\n    b: 2,\n  }.a - 1;",
    );
    expect(source).not.toBe(FIRST.run.source);
    const text = message(SPEC, "markers", { sourceOverride: { [ID]: source } });
    expect(text).toContain("the marker `// @step probe`");
    expect(text).toContain("highlights line");
    expect(text).toContain("the statement that just ran is line");
    expect(text).toContain("directly after that whole statement");
  });
});

describe("execute", () => {
  it("says the run failed, with the error, and the beat count against the band", () => {
    const broken = message(SPEC, "execute", {
      sourceOverride: {
        [ID]: FIRST.run.source.replace("count = count + 1;", "count = countt + 1;"),
      },
    });
    expect(broken).toContain(
      "running the SOURCE on the default input failed with: countt is not defined",
    );
    const flat = message(SPEC, "execute", {
      sourceOverride: { [ID]: FIRST.run.source.replace(/\s*\/\/ @step clear/, "") },
    });
    expect(flat).toMatch(/beats when run on the default input, outside 5-16/);
  });
});

describe("differential", () => {
  it("puts the model's complaint next to the answer the solution gave", () => {
    const text = message(
      { ...SPEC, checkReference: () => "said 3, but the brute force says 4" },
      "differential",
    );
    expect(text).toMatch(
      /clear-lowest on \{"n":"\d+"\} returned \d+: said 3, but the brute force says 4/,
    );
  });
  it("names which of randomValues and checkReference is missing, and a reference that throws", () => {
    expect(message({ ...SPEC, randomValues: undefined }, "differential")).toContain(
      "no randomValues",
    );
    expect(message({ ...SPEC, checkReference: undefined }, "differential")).toContain(
      "no checkReference",
    );
    const threw = message(
      {
        ...SPEC,
        checkReference: () => {
          throw new Error("bad index");
        },
      },
      "differential",
    );
    expect(threw).toContain("checkReference threw: bad index");
  });
});

describe("examples", () => {
  it("names the example, and prints both answers in the same shape", () => {
    const text = message(
      { ...SPEC, examples: [{ input: { n: "11" }, result: "[9]" }] },
      "examples",
    );
    expect(text).toContain('on example 1 {"n":"11"}: returned 3, the example says [9]');
  });
});

describe("mutation", () => {
  it("says which broken versions survived and what to strengthen", () => {
    const weak: DemoSpec = {
      ...SPEC,
      approaches: [FIRST],
      randomValues: () => ({ n: "0" }),
      checkReference: () => null,
      examples: [{ input: { n: "0" }, result: "0" }],
    };
    const gate = mutationGate(weak, { limit: 6, minKillRate: 1 });
    expect(gate.ok).toBe(false);
    expect(gate.message).toContain("these got through:");
    expect(gate.message).toContain("checkReference and randomValues are too weak");
  });
});

describe("shape", () => {
  const expected = { id: "x-1", approaches: ["a"], fields: ["n"] };
  const makeGood = () => ({
    id: "x-1",
    label: "1 · X",
    fields: [{ name: "n" }],
    approaches: [
      {
        id: "a",
        label: "l",
        summary: "s",
        build: () => ({}),
        setup: () => ({}),
        run: {
          source: "function f(n) {\n  let a = 1;\n  // @step open\n  return a;\n}",
          entry: "f",
          watch: [],
          notes: { open: "x" },
        },
      },
    ],
    defaultApproach: "a",
    provenance: {},
    examples: [{}],
    randomValues: () => ({}),
    checkReference: () => null,
  });
  const good = makeGood();
  const one = (change: (d: typeof good) => unknown): string =>
    checkShape(change(makeGood()), expected).join(" | ");

  it("accepts a good spec", () => {
    expect(checkShape(good, expected)).toEqual([]);
  });
  it("names a missing demo export", () => {
    expect(checkShape(undefined, expected)[0]).toContain("export const demo");
  });
  it("names a wrong id, wrong fields and wrong approach ids", () => {
    expect(one((d) => ({ ...d, id: "y" }))).toContain('demo.id is "y" but must be exactly "x-1"');
    expect(one((d) => ({ ...d, fields: [{ name: "m" }] }))).toContain(
      "demo.fields are named m but must be exactly n",
    );
    expect(one((d) => ({ ...d, approaches: [{ ...d.approaches[0], id: "b" }] }))).toContain(
      "must be exactly, in this order: a",
    );
  });
  it("names a missing piece of the spec", () => {
    expect(one((d) => ({ ...d, randomValues: undefined }))).toContain(
      "demo.randomValues is missing",
    );
    expect(one((d) => ({ ...d, checkReference: undefined }))).toContain(
      "demo.checkReference is missing",
    );
    expect(one((d) => ({ ...d, provenance: undefined }))).toContain("demo.provenance is missing");
  });
  it("names a step with no NOTES entry, a malformed marker, and an entry that is not declared", () => {
    const run = (source: string, entry = "f", notes: Record<string, string> = { open: "x" }) =>
      one((d) => ({
        ...d,
        approaches: [{ ...d.approaches[0], run: { ...d.approaches[0].run, source, entry, notes } }],
      }));
    expect(run("function f() {\n  // @step open\n  // @step close\n}")).toContain(
      'SOURCE has `// @step close` but NOTES has no entry "close" (NOTES has: open)',
    );
    expect(run("function f() {\n  // @step open now please\n}")).toContain(
      "line 2 of SOURCE, `// @step open now please`, is not a beat",
    );
    expect(run("function f() {\n  // @step open\n}", "g")).toContain(
      "SOURCE declares no `function g`",
    );
  });
});

describe("files", () => {
  const base = { "index.ts": "", "input.ts": "", "reference.ts": "", "views.ts": "", "a.ts": "" };
  const say = (files: Record<string, string>): string => checkFiles(files, ["a"]).join(" | ");
  it("names the forbidden call and its line", () => {
    expect(say({ ...base, "a.ts": 'const a = 1;\nconst b = eval("1");' })).toContain(
      "a.ts line 2 uses `eval(`",
    );
  });
  it("names the import, the size, the file name and the missing block", () => {
    expect(say({ ...base, "a.ts": 'import fs from "node:fs";' })).toContain('imports "node:fs"');
    expect(say({ ...base, "a.ts": "x".repeat(MAX_BYTES + 1) })).toContain(
      "a.ts is " + String(MAX_BYTES + 1) + " characters",
    );
    expect(say({ ...base, "Bad Name.ts": "" })).toContain(
      '"Bad Name.ts" is not an allowed file name',
    );
    const { "views.ts": _views, ...rest } = base;
    void _views;
    expect(say(rest)).toContain("no block for views.ts");
  });
});

describe("load", () => {
  it("names the shape problem of a real folder, run through the isolated child process", () => {
    const root = process.cwd();
    const dir = path.join(root, "src", "demos", "fixtureBroken9192");
    try {
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, "index.ts"), "export const nothing = 1;\n");
      const report = isolatedGates(root)("fixtureBroken9192", {
        id: "fixture-broken-9192",
        approaches: ["a"],
        fields: ["n"],
      });
      expect(report.ok).toBe(false);
      expect(report.gates[0]?.gate).toBe("shape");
      expect(report.gates[0]?.message).toContain("export const demo");

      writeFileSync(
        path.join(dir, "index.ts"),
        'import { gone } from "./missing";\nexport const demo = gone;\n',
      );
      const loaded = isolatedGates(root)("fixtureBroken9192", {
        id: "fixture-broken-9192",
        approaches: ["a"],
        fields: ["n"],
      });
      expect(loaded.gates[0]?.gate).toBe("load");
      expect(loaded.gates[0]?.message).toContain("loading or running the folder threw");
      expect(loaded.gates[0]?.message).toContain("./missing");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("load: a throw names the file, line and source line", () => {
  it("points at the .join on a list field that was left a string", () => {
    const root = process.cwd();
    const dir = path.join(root, "src", "demos", "fixtureBroken9193");
    try {
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, "input.ts"), 'export const parsed: string = "2, 1, +";\n');
      writeFileSync(
        path.join(dir, "index.ts"),
        'import { parsed } from "./input";\nconst label = (parsed as unknown as string[]).join(" ");\nexport const demo = { label };\n',
      );
      const out = isolatedGates(root)("fixtureBroken9193", {
        id: "fixture-broken-9193",
        approaches: ["a"],
        fields: ["n"],
      });
      const message = out.gates[0]?.message ?? "";
      expect(out.gates[0]?.gate).toBe("load");
      expect(message).toContain("is not a function");
      expect(message).toContain("It threw at index.ts line 2");
      expect(message).toContain("parsed as unknown as string[]");
      expect(message).toContain("plain string in `values`");
      expect(message).toContain("nothing may run at import time");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("the write prompt states every rule the checks enforce", () => {
  const rules = writeRules({ id: "x-9", fields: ["nums", "k"], approachIds: ["a", "b"] }).join(
    "\n",
  );
  const mentions: Array<[string, string]> = [
    ["the id", 'id exactly "x-9"'],
    ["the field names", "named exactly nums, k"],
    ["the approach ids", "exactly the ids a, b in that order"],
    ["the beat band", "5 to 16 beats"],
    ["the marker form", "`// @step key if <expression>`"],
    ["marker placement", "directly AFTER the whole statement"],
    ["NOTES keys", "one entry for every `// @step key`"],
    ["the placeholder syntax", "`{name}`"],
    ["WATCH names", "Declare WATCH first"],
    ["view sources", "`source` must be a name declared"],
    ["the layout", "at most 2 `panels`"],
    ["list answers", "`formatList`"],
    ["the reference comparison", "`sameAnswer(result, expectedText)`"],
    ["the mutation check", "mutation check"],
    ["the C# listing", "`// @js:<line>`"],
    ["imports", "../../lib/"],
    ["file limits", "At most 12 files"],
    ["list fields arrive as strings", "plain STRING in `values`"],
    ["list parser makes a real array", "into a REAL array"],
    ["no work at import", "Nothing runs at import time"],
    ["every beat line is mirrored in C#", "every line a `// @step` marker follows"],
    ["views take only their listed fields", "no other properties"],
  ];
  for (const [what, text] of mentions) {
    it("says " + what, () => expect(rules).toContain(text));
  }
});

describe("typecheck and registration", () => {
  it("fails a folder TypeScript rejects, naming file and line", () => {
    const root = process.cwd();
    const src = path.join(root, "src", "demos", "numberOf1Bits191");
    const dir = path.join(root, "src", "demos", "fixtureBroken9194");
    try {
      mkdirSync(dir, { recursive: true });
      for (const name of readdirSync(src)) {
        let text = readFileSync(path.join(src, name), "utf8").replaceAll(
          "number-of-1-bits-191",
          "fixture-broken-9194",
        );
        if (name === "views.ts")
          text = text.replace(/kind: "(\w+)",/, 'kind: "$1", bogusProp: true,');
        writeFileSync(path.join(dir, name), text);
      }
      const report = isolatedGates(root)("fixtureBroken9194", {
        id: "fixture-broken-9194",
        approaches: SPEC.approaches.map((a) => a.id),
        fields: SPEC.fields.map((f) => f.name),
      });
      const failed = report.gates.find((g) => g.gate === "typecheck");
      expect(failed?.ok).toBe(false);
      expect(failed?.message).toMatch(/views\.ts line \d+: .*bogusProp/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
      for (const file of readdirSync(path.join(root, "src", "demos", "__golden__"))) {
        if (file.startsWith("fixture-broken-9194.")) {
          rmSync(path.join(root, "src", "demos", "__golden__", file), { force: true });
        }
      }
    }
  }, 120000);

  it("registration also maps the folder in structure.test.ts", () => {
    const root = mkdtempSync(path.join(tmpdir(), "register-"));
    try {
      mkdirSync(path.join(root, "src", "demos"), { recursive: true });
      for (const name of ["index.ts", "patterns.ts", "structure.test.ts"]) {
        cpSync(
          path.join(process.cwd(), "src", "demos", name),
          path.join(root, "src", "demos", name),
        );
      }
      registerProblem(root, { folder: "fooBar9", id: "foo-bar-9", pattern: "Design" });
      const structure = readFileSync(path.join(root, "src", "demos", "structure.test.ts"), "utf8");
      expect(structure).toContain('import { demo as fooBar9 } from "./fooBar9";');
      expect(structure).toContain("  fooBar9: fooBar9,");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
