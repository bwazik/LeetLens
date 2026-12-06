import { describe, expect, it } from "vitest";
import facts11 from "../../src/problems/11-container-with-most-water/facts.json";
import reply136 from "./fixtures/draft-136.reply.json";
import facts136 from "./fixtures/draft-136.facts.json";
import { DraftBundleSchema, type DraftBundle } from "../../src/lib/spec/schema";
import spec11 from "../../src/problems/11-container-with-most-water/spec.json";
import { checkStatic, digestOf, signatureOf } from "./static";
import { formatViolation, MAX_LINE } from "./violation";

const sig11 = facts11.signature;
// The real #11 spec, not the teaching example: the rules below are checked against a draft
// that uses every shape a spec can (a hidden expr value, two branches of guarded markers, a
// note detail), so the cases stay as rich as the checks themselves.
// Not parsed through DraftBundleSchema: a new draft may not write `detail`, `draw` or
// `expr` (A1 rejects them), but these checks still run over a legacy spec that does, so
// the base is the rich shape built here and the cases below stay reachable.
const base = (): DraftBundle =>
  structuredClone({
    pattern: spec11.pattern,
    compare: spec11.compare,
    approaches: spec11.approaches,
    reference: spec11.reference,
    rule: "The water is held up to the shorter wall, so move the shorter wall inward.",
    traces: [
      { example: 1, states: ["best = 0", "49"] },
      { example: 2, states: ["best = 0", "1"] },
    ],
  } as unknown as DraftBundle);
const rules = (b: DraftBundle, sig = sig11) =>
  checkStatic(b, sig).issues.map((i) => i.check + ":" + i.rule + "@" + i.where);

function edit(fn: (b: DraftBundle) => void): DraftBundle {
  const b = base();
  fn(b);
  return b;
}
const walk = (b: DraftBundle) => b.approaches[0];

describe("a clean draft passes", () => {
  it("the real #11 spec passes with no issue and an empty signature", () => {
    const r = checkStatic(base(), sig11);
    expect(r.issues).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.signature).toBe("");
  });

  it("a real reply from a free model passes too (#136, drafted live on 2026-12-05, run 47558835767)", () => {
    const bundle = DraftBundleSchema.parse(reply136);
    expect(checkStatic(bundle, facts136.signature).ok).toBe(true);
  });
});

describe("every rule fires on a draft that breaks it, and names where", () => {
  const cases: [string, (b: DraftBundle) => void, string][] = [
    [
      "A3 line-length",
      (b) => (walk(b).code[1] = "  let x = 0; " + "/*".padEnd(220, "x")),
      "A3:line-length@approach two-pointers",
    ],
    ["A3 parse", (b) => (walk(b).code[1] = "  let left = ;"), "A3:parse@approach two-pointers"],
    [
      "A3 undefined-name",
      (b) => (walk(b).code[1] = "  let left = nowhere;"),
      "A3:undefined-name@approach two-pointers",
    ],
    [
      "A3 no-function",
      (b) => (walk(b).code[0] = "function other(height) {"),
      "A3:no-function@approach two-pointers",
    ],
    [
      "A3 banned",
      (b) => (walk(b).code[1] = "  let left = eval('0');"),
      "A3:banned@approach two-pointers",
    ],
    [
      "A3 arity",
      (b) => (walk(b).code[0] = "function maxArea(height, extra) {"),
      "A3:arity@approach two-pointers",
    ],
    [
      "A3 on the reference",
      (b) => (b.reference[1] = "  let best = missing;"),
      "A3:undefined-name@reference",
    ],
    ["A3 reference arity", (b) => (b.reference[0] = "function maxArea() {"), "A3:arity@reference"],
    [
      "A4 marker-grammar",
      (b) => (walk(b).code[5] = "  // @step"),
      "A4:marker-grammar@approach two-pointers",
    ],
    [
      "A4 marker-no-statement",
      (b) => walk(b).code.splice(0, 0, "  // @step first"),
      "A4:marker-no-statement@approach two-pointers",
    ],
    [
      "A4 marker-dead",
      (b) => walk(b).code.splice(walk(b).code.length - 1, 0, "  // @step late"),
      "A4:marker-dead@approach two-pointers",
    ],
    [
      "A4 guard-undeclared",
      (b) => (walk(b).code[16] = "      // @step move-left if ghost < 1"),
      "A4:guard-undeclared@approach two-pointers",
    ],
    [
      "A4 guard-parse",
      (b) => (walk(b).code[16] = "      // @step move-left if left <"),
      "A4:guard-parse@approach two-pointers",
    ],
    [
      "A4 no-markers",
      (b) => (
        (walk(b).code = walk(b).code.filter((l) => !l.includes("@step"))),
        (walk(b).notes = undefined)
      ),
      "A4:no-markers@approach two-pointers",
    ],
    [
      "A4 note-key",
      (b) => (walk(b).notes = { nope: { why: "No such marker." } }),
      "A4:note-key@approach two-pointers",
    ],
    [
      "A4 loop-no-marker",
      (b) => (
        (walk(b).code = walk(b).code.filter((l) => !/move-|done/.test(l))),
        (walk(b).notes = undefined)
      ),
      "A4:loop-no-marker@approach two-pointers",
    ],
    [
      "A2 watch-undeclared",
      (b) => (walk(b).watch[1] = "totally"),
      "A2:watch-undeclared@approach two-pointers",
    ],
    [
      "A2 overlay-undeclared",
      (b) => (walk(b).watch[0] = { name: "height", overlays: [{ role: "pointer", var: "ghost" }] }),
      "A2:overlay-undeclared@approach two-pointers",
    ],
    [
      "A2 expr-undeclared",
      (b) => (walk(b).watch[1] = { name: "maxArea", expr: "ghost + 1" }),
      "A2:expr-undeclared@approach two-pointers",
    ],
    [
      "A2 expr-parse",
      (b) => (walk(b).watch[1] = { name: "maxArea", expr: "1 +" }),
      "A2:expr-parse@approach two-pointers",
    ],
    [
      "A2 hidden-needs-expr",
      (b) => (walk(b).watch[2] = { name: "area", draw: false }),
      "A2:hidden-needs-expr@approach two-pointers",
    ],
    [
      "A2 hidden-extra",
      (b) => (walk(b).watch[2] = { name: "area", expr: "area", draw: false, label: "Area" }),
      "A2:hidden-extra@approach two-pointers",
    ],
    [
      "A2 detail-name",
      (b) => (walk(b).notes!.init = { why: "Start wide.", detail: "see {ghost}" }),
      "A2:detail-name@approach two-pointers",
    ],
  ];
  for (const [name, change, expected] of cases)
    it(name, () => {
      expect(rules(edit(change))).toContain(expected);
    });
});

describe("the traces", () => {
  const expected = ["49", "1"];

  it("passes when every trace ends at the example's expected output", () => {
    expect(checkStatic(base(), sig11, expected).issues).toEqual([]);
  });

  it("fails when a trace ends somewhere else, and names where", () => {
    const b = edit((x) => {
      x.traces[0]!.states[x.traces[0]!.states.length - 1] = "50";
    });
    const r = checkStatic(b, sig11, expected);
    const line = digestOf(r.issues)[0] ?? "";
    expect(line).toContain("A2/trace-last at traces[0].states (example 1)");
    expect(line).toContain("found '50'.");
    expect(line).toContain("the last state is 49");
  });

  it("refuses a last state that ends on a sentence carrying the answer", () => {
    // #20 on Gemini ended on "stack pops '(', mismatch with ']', false". A tail match read
    // that as the answer, which hid a walk that never stated its conclusion. The last state
    // is the answer itself, trimmed and compared as JSON.
    const prose = edit((x) => {
      x.traces = [x.traces[0]!];
      x.traces[0]!.states = ["push (", "stack pops '(', mismatch with ']', false"];
    });
    const refused = checkStatic(prose, sig11, ["false"]).issues.filter(
      (i) => i.rule === "trace-last",
    );
    expect(refused.length).toBe(1);
    const bare = edit((x) => {
      x.traces = [x.traces[0]!];
      x.traces[0]!.states = ["push (", "false"];
    });
    expect(
      checkStatic(bare, sig11, ["false"]).issues.filter((i) => i.rule === "trace-last"),
    ).toEqual([]);
  });

  it("fails when an example has no trace", () => {
    const b = edit((x) => {
      x.traces = x.traces.slice(0, 1);
    });
    const line = digestOf(checkStatic(b, sig11, expected).issues)[0] ?? "";
    expect(line).toContain("A2/trace-missing");
    expect(line).toContain("no trace for example 2");
  });
});

describe("the allowed names travel with the message", () => {
  it("an undeclared watch lists what the function declares", () => {
    const r = checkStatic(
      edit((b) => (walk(b).watch[1] = "totally")),
      sig11,
    );
    const m = r.issues.find((i) => i.rule === "watch-undeclared")?.message ?? "";
    expect(m).toContain("declared:");
    expect(m).toContain("height");
  });
  it("a bad note key lists the marker keys", () => {
    const r = checkStatic(
      edit((b) => (walk(b).notes = { nope: { why: "x" } })),
      sig11,
    );
    expect(r.issues.find((i) => i.rule === "note-key")?.message).toContain("move-left");
  });
});

describe("the signature", () => {
  it("is the same for the same (check, rule) pairs however the message reads", () => {
    const a = signatureOf([{ check: "A2", rule: "watch-undeclared", message: "one" }]);
    const b = signatureOf([
      { check: "A2", rule: "watch-undeclared", message: "two" },
      { check: "A2", rule: "watch-undeclared", message: "three" },
    ]);
    expect(a).toBe(b);
  });
  it("differs when a different rule fails", () => {
    expect(signatureOf([{ check: "A2", rule: "watch-undeclared", message: "" }])).not.toBe(
      signatureOf([{ check: "A4", rule: "note-key", message: "" }]),
    );
  });
  it("is empty when nothing failed and set when something did", () => {
    expect(checkStatic(base(), sig11).signature).toBe("");
    expect(
      checkStatic(
        edit((b) => (walk(b).watch[1] = "totally")),
        sig11,
      ).signature,
    ).toHaveLength(12);
  });
});

describe("the digest", () => {
  it("is one line per failure, and caps how many lines it sends", () => {
    const r = checkStatic(
      edit((b) => (walk(b).watch[1] = "totally")),
      sig11,
    );
    const lines = digestOf(r.issues);
    expect(lines[0]).toMatch(
      /^A2\/watch-undeclared at watch\[1\] \(totally\) in approach two-pointers: /,
    );
    const many = Array.from({ length: 12 }, () => r.issues[0]);
    expect(digestOf(many)).toHaveLength(9);
    expect(digestOf(many).at(-1)).toBe("and 4 more");
  });

  it("carries the four facts a repair needs: path, found, allowed and the fix", () => {
    const r = checkStatic(
      edit(
        (b) =>
          (walk(b).watch[0] = { name: "height", overlays: [{ role: "pointer", var: "ghost" }] }),
      ),
      sig11,
    );
    const line = digestOf(r.issues)[0] ?? "";
    expect(line).toContain(
      "A2/overlay-undeclared at watch[0].overlays (height) in approach two-pointers:",
    );
    expect(line).toContain("found 'ghost'.");
    expect(line).toContain("Allowed declared names:");
    expect(line).toContain("height");
    expect(line).toMatch(/\. [A-Z].*\.$/);
  });

  it("names the note key and the marker keys a note may use", () => {
    const r = checkStatic(
      edit((b) => (walk(b).notes = { nope: { why: "x" } })),
      sig11,
    );
    const line = digestOf(r.issues)[0] ?? "";
    expect(line).toContain("A4/note-key at notes.nope (nope)");
    expect(line).toContain("found 'nope'.");
    expect(line).toContain("Allowed the marker keys: init, move-left");
  });

  it("falls back to the message when a rule has no parts, and never runs long", () => {
    const long = formatViolation({
      check: "A3",
      rule: "banned",
      where: "approach a",
      message: "x".repeat(400),
    });
    expect(long.startsWith("A3/banned at approach a in approach a: ")).toBe(true);
    expect(long.length).toBe(MAX_LINE);
    expect(long.endsWith("...")).toBe(true);
  });
});

describe("what a warning is", () => {
  it("a collection the code keeps and nothing draws is a warning, not a failure", () => {
    const b = edit((x) => {
      walk(x).code.splice(1, 0, "  const seen = [];", "  seen.push(0);");
    });
    const r = checkStatic(b, sig11);
    expect(r.ok).toBe(true);
    expect(r.warnings.join(" ")).toContain("seen");
  });
});
