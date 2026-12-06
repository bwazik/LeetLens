/**
 * Tests for the gates themselves.
 *
 * A gate that cannot fail is decoration, so each problem gets a set of
 * deliberately wrong solutions - an off-by-one, an inverted condition, a lost
 * branch - and every one of them has to be rejected. The last group checks the
 * line attribution against the TypeScript parser on the two shapes that broke
 * the old indentation rule.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { DemoSpec } from "../src/lib/demo";
import type { Plan } from "../src/lib/plan";
import { PROBLEMS } from "../src/demos";
import {
  expectedMarkerLine,
  runGates,
  examplesGate,
  unfilledNotes,
  visibleGate,
  VIEW_VALUE_KEYS,
} from "./gates-core";
import { scanStatements, statementBefore } from "../src/lib/trace/markers";

const SPECS = Object.fromEntries(PROBLEMS.map((spec) => [spec.id, spec]));

interface Mutant {
  name: string;
  approach: string;
  from: string;
  to: string;
}

const MUTANTS: Record<string, Mutant[]> = {
  "decode-string-394": [
    {
      name: "off-by-one: one copy short",
      approach: "stack",
      from: "while (k < repeat) {",
      to: "while (k < repeat - 1) {",
    },
    {
      name: "off-by-one: digits concatenated instead of shifted",
      approach: "stack",
      from: "number = number * 10 + Number(ch);",
      to: "number = number + Number(ch);",
    },
    {
      name: "lost prefix on close",
      approach: "stack",
      from: "text = before + added;",
      to: "text = added;",
    },
    {
      name: "inverted guard: skips a character every time",
      approach: "count-build",
      from: "i = i + 1;",
      to: "i = i + 2;",
    },
  ],
  "two-sum-167": [
    {
      name: "off-by-one: pointer jumps two",
      approach: "two-pointers",
      from: "l = l + 1;",
      to: "l = l + 2;",
    },
    {
      name: "inverted comparison: moves the wrong end",
      approach: "two-pointers",
      from: "if (sum < target) {",
      to: "if (sum > target) {",
    },
    {
      name: "off-by-one: zero-based answer",
      approach: "two-pointers",
      from: "return [l + 1, r + 1];",
      to: "return [l, r];",
    },
    {
      name: "inverted comparison: brute force accepts the wrong pair",
      approach: "brute-force",
      from: "if (sum === target) {",
      to: "if (sum !== target) {",
    },
  ],
  "level-order-102": [
    {
      name: "inverted guard: returns before walking",
      approach: "bfs",
      from: "if (!root) {",
      to: "if (root) {",
    },
    {
      name: "off-by-one: counts two per node",
      approach: "bfs",
      from: "remaining = remaining - 1;",
      to: "remaining = remaining - 2;",
    },
    {
      name: "lost branch: queues the left child twice",
      approach: "bfs",
      from: "if (node.right) queue.push(node.right);",
      to: "if (node.right) queue.push(node.left);",
    },
  ],
};

describe("the gates pass on the real problems", () => {
  for (const spec of PROBLEMS) {
    it(spec.id + ": every gate passes", () => {
      const gates = runGates(spec, { samples: 6 });
      const failed = gates.filter((gate) => !gate.ok);
      expect(failed.map((gate) => gate.gate + ": " + gate.message)).toEqual([]);
      expect(gates).toHaveLength(12);
    });
  }
});

describe("the gates reject a deliberately wrong solution", () => {
  for (const [id, mutants] of Object.entries(MUTANTS)) {
    const spec = SPECS[id];
    for (const mutant of mutants) {
      it(id + " · " + mutant.name, () => {
        const source = spec.approaches.find((a) => a.id === mutant.approach)?.run.source ?? "";
        expect(source).toContain(mutant.from);
        const mutated = source.replace(mutant.from, mutant.to);
        const gates = runGates(spec, {
          sourceOverride: { [mutant.approach]: mutated },
          samples: 8,
        });
        const failed = gates.filter((gate) => !gate.ok);
        expect(failed.length, "no gate noticed " + mutant.name).toBeGreaterThan(0);
        expect(failed.map((gate) => gate.gate)).not.toContain("markers");
      });
    }
  }
});

describe("a wrong solution and a wrong reference do not vouch for each other", () => {
  it("the examples gate fails them both, where the differential gate passes them", () => {
    const spec = SPECS["decode-string-394"];
    const approach = spec.approaches[0];
    // One line off, in the source and in the reference: they agree with each
    // other on every random input, and disagree with the worked examples.
    const source = approach.run.source.replace("while (k < repeat) {", "while (k < repeat - 1) {");
    expect(source).not.toBe(approach.run.source);
    const gates = runGates(spec, {
      sourceOverride: { [approach.id]: source },
      checkReferenceOverride: () => null,
      samples: 6,
    });
    const byName = (name: string) => gates.find((gate) => gate.gate === name);
    expect(byName("differential")?.ok).toBe(true);
    expect(byName("examples")?.ok).toBe(false);
    expect(byName("examples")?.message).toMatch(/the example says/);
  });
});

describe("a runaway source fails as a sentence, not a hang", () => {
  const spec = SPECS["decode-string-394"];
  const run = (from: string, to: string, timeoutMs: number) => {
    const source = spec.approaches[0].run.source.replace(from, to);
    expect(source).not.toBe(spec.approaches[0].run.source);
    return runGates(spec, {
      sourceOverride: { [spec.approaches[0].id]: source },
      timeoutMs,
      samples: 1,
    }).find((gate) => gate.gate === "execute");
  };

  it("an endless loop with no beats hits the wall clock", () => {
    const started = Date.now();
    const execute = run("while (k < repeat) {", "while (k >= 0) {", 300);
    expect(execute?.ok).toBe(false);
    expect(execute?.message).toMatch(/did not finish within 300 ms/);
    expect(Date.now() - started).toBeLessThan(10_000);
  });

  it("an endless loop that beats hits the step ceiling", () => {
    const execute = run("while (i < s.length) {", "while (true) {", 3000);
    expect(execute?.ok).toBe(false);
    expect(execute?.message).toMatch(/step ceiling/);
  });
});

describe("a beat's line, per the parser", () => {
  const derived = (source: string, line: number) =>
    statementBefore(scanStatements(source.split("\n")), line - 1) + 1;

  it("attributes a statement spread over several lines to its first line", () => {
    const source = [
      "function f(a) {",
      "  const total = a[0]",
      "    + a[1]",
      "    + a[2];",
      "  // @step summed",
      "  return total;",
      "}",
    ].join("\n");
    expect(derived(source, 5)).toBe(2);
    expect(expectedMarkerLine(source, 5)).toBe(2);
  });

  it("attributes a marker inside an `else` to the `if` that chose it", () => {
    const source = [
      "function f(a) {",
      "  if (a > 0) {",
      "    a = a - 1;",
      "  } else {",
      "    // @step negative",
      "    a = 0;",
      "  }",
      "  return a;",
      "}",
    ].join("\n");
    expect(derived(source, 5)).toBe(2);
    expect(expectedMarkerLine(source, 5)).toBe(2);
  });

  it("attributes a marker that opens a block to the statement that owns it", () => {
    const source = [
      "function f(a) {",
      "  while (a > 0) {",
      "    // @step loop",
      "    a = a - 1;",
      "  }",
      "  return a;",
      "}",
    ].join("\n");
    expect(derived(source, 3)).toBe(2);
    expect(expectedMarkerLine(source, 3)).toBe(2);
  });
});

describe("the examples gate compares answers, not spellings", () => {
  const spec = SPECS["two-sum-167"];
  const first = spec.examples[0];
  const withResult = (result: string) => ({
    ...spec,
    approaches: spec.approaches.slice(0, 1),
    examples: [{ ...first, result }],
  });
  const verdict = (result: string) => examplesGate(withResult(result), {});
  const solved = first.result; // e.g. "[1, 2]"

  it("passes the right answer written as compact JSON, quoted items, or a bare list", () => {
    const items = JSON.parse(solved) as number[];
    expect(verdict(solved).ok).toBe(true);
    expect(verdict(JSON.stringify(items)).ok).toBe(true);
    expect(verdict(JSON.stringify(items.map(String))).ok).toBe(true);
    expect(verdict(items.join(",")).ok).toBe(true);
  });

  it("still fails a wrong answer, and prints both sides in one shape", () => {
    const items = JSON.parse(solved) as number[];
    const wrong = verdict(JSON.stringify([...items].reverse().concat(99)));
    expect(wrong.ok).toBe(false);
    expect(wrong.message).toContain("returned " + JSON.stringify(items));
    expect(wrong.message).toContain(
      "the example says " + JSON.stringify([...items].reverse().concat(99)),
    );
  });
});

describe("the contract gate names an unfilled placeholder", () => {
  it("says which {name}, in which note, and what WATCH declares", () => {
    const spec = SPECS["two-sum-167"];
    const approach = spec.approaches[0];
    const noted = {
      ...spec,
      approaches: [
        {
          ...approach,
          build: (values: Record<string, string>) => {
            const plan = approach.build(values);
            return {
              ...plan,
              steps: plan.steps.map((step) => ({
                ...step,
                note: step.note + " Left: {ghostName}.",
              })),
            };
          },
        },
      ],
    };
    const gate = runGates(noted, { samples: 1 }).find((g) => g.gate === "contract");
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("{ghostName} is not a name in WATCH");
    expect(gate?.message).toContain(approach.id);
    expect(gate?.message).toMatch(/the note for ".+" \(steps 0, 1/);
    expect(gate?.message).toMatch(/WATCH, which declares only: /);
  });
});

describe("the gates that would have caught the 84 picture", () => {
  const SPEC = SPECS["largest-rectangle-in-histogram-84"] as DemoSpec;

  /** A copy of the problem whose every approach draws its rows without pointers. */
  function withoutPointers(spec: DemoSpec): DemoSpec {
    return {
      ...spec,
      approaches: spec.approaches.map((approach) => ({
        ...approach,
        build: (values: Record<string, string>) => {
          const plan = approach.build(values);
          return {
            ...plan,
            views: plan.views.map((view) =>
              view.kind === "array" ? { ...view, pointers: undefined } : view,
            ),
          };
        },
      })),
    };
  }

  it("catches a row the walk indexes that no pointer marks", () => {
    // The 84 defect: `heights[i]` is read by index, the note says "bar 4", and
    // the picture is six bars with nothing on them.
    const gate = runGates(withoutPointers(SPEC), { requireState: true, samples: 1 }).find(
      (entry) => entry.gate === "pointers",
    );
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("`heights`");
    expect(gate?.message).toContain("draws no pointer");
    expect(gate?.message).toContain("monotonic-stack");
  });

  it("catches a pointer aimed at a value WATCH never records", () => {
    const blind = {
      ...SPEC,
      approaches: SPEC.approaches.map((approach) => ({
        ...approach,
        build: (values: Record<string, string>) => {
          const plan = approach.build(values);
          return {
            ...plan,
            views: plan.views.map((view) =>
              view.kind === "array"
                ? {
                    ...view,
                    pointers: [
                      ...(view.pointers ?? []),
                      { name: "edge", indexSource: "notWatched" },
                    ],
                  }
                : view,
            ),
          };
        },
      })),
    };
    const gate = runGates(blind, { requireState: true, samples: 1 }).find(
      (entry) => entry.gate === "pointers",
    );
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("`notWatched`");
    expect(gate?.message).toContain("can never be drawn");
  });

  it("passes on the real problem, and checks both approaches", () => {
    const gates = runGates(SPEC, { requireState: true, samples: 1 });
    const gate = gates.find((entry) => entry.gate === "pointers");
    expect(gate?.ok).toBe(true);
    // 2 approaches, one `heights` row each: the gate is looking at something.
    expect(gate?.message).toContain("2 indexed rows");
  });
});

describe("the gates that would have caught the 739 picture", () => {
  const SPEC = SPECS["daily-temperatures-739"] as DemoSpec;
  const APPROACH = "monotonic-stack";
  const original = SPEC.approaches.find((approach) => approach.id === APPROACH);
  if (original === undefined) throw new Error("the 739 stack approach is missing");

  /** The old source: one beat per day, the pops hidden behind the push marker. */
  const OLD_SOURCE = `function dailyTemperatures(temperatures) {
  const answer = new Array(temperatures.length).fill(0);
  const stack = [];
  for (let i = 0; i < temperatures.length; i += 1) {
    while (stack.length > 0 && temperatures[i] > temperatures[stack[stack.length - 1]]) {
      const j = stack.pop();
      answer[j] = i - j;
    }
    stack.push(i);
    // @step push
  }
  // @step done
  return answer;
}`;

  /** A copy of the problem whose approach builds a plan the test has edited. */
  function withPlan(edit: (plan: Plan) => Plan): DemoSpec {
    return {
      ...SPEC,
      approaches: SPEC.approaches.map((approach) =>
        approach.id === APPROACH
          ? {
              ...approach,
              build: (values: Record<string, string>) => edit(approach.build(values)),
            }
          : approach,
      ),
    };
  }

  /** A copy of the problem whose approach runs a different source. */
  function withSource(source: string): DemoSpec {
    return {
      ...SPEC,
      approaches: SPEC.approaches.map((approach) =>
        approach.id === APPROACH ? { ...approach, run: { ...approach.run, source } } : approach,
      ),
    };
  }

  function gateOf(spec: DemoSpec, name: string, requireState = true) {
    return runGates(spec, { requireState, samples: 1 }).find((gate) => gate.gate === name);
  }

  it("catches the stack the picture never draws", () => {
    // The 739 defect: the code pushes and pops a stack, and no view shows it.
    const hidden = withPlan((plan) => ({
      ...plan,
      views: plan.views.filter((view) => view.kind !== "stack"),
      layout: { canvas: "waits", panels: [{ id: "input", views: ["temps"] }] },
    }));
    const gate = gateOf(hidden, "state");
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("`waiting`");
    expect(gate?.message).toContain("no view draws it");
  });

  it("catches a structure drawn by a view that cannot show it", () => {
    // A stack drawn as a row is a picture that says the wrong thing about the order.
    const wrong = {
      ...SPEC,
      approaches: SPEC.approaches.map((approach) =>
        approach.id === APPROACH
          ? {
              ...approach,
              state: [{ name: "waiting", kind: "stack" as const, view: "waits" }],
            }
          : approach,
      ),
    };
    const gate = gateOf(wrong, "state");
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("cannot show it");
    expect(gate?.message).toContain("use the stack view");
  });

  it("catches an approach that declares no state at all", () => {
    const bare = {
      ...SPEC,
      approaches: SPEC.approaches.map((approach) =>
        approach.id === APPROACH ? { ...approach, state: undefined } : approach,
      ),
    };
    const gate = gateOf(bare, "state");
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("declares no `state`");
  });

  it("catches a loop body that changes state and holds no marker", () => {
    // One beat per day was the whole bug: the pops had no beat of their own.
    const gate = gateOf(withSource(OLD_SOURCE), "beats");
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("changes state");
    expect(gate?.message).toContain("holds no `// @step` marker");
  });

  it("catches a value drawn as undefined", () => {
    // The old last beat said "TEMPERATURE TODAY undefined": `i` was out of scope
    // when the done marker read it.
    const shown = withPlan((plan) => ({
      ...plan,
      views: [
        ...plan.views,
        { kind: "scalar", id: "today", label: "temperature today", source: "todayTemp" },
      ],
      layout: {
        canvas: "waits",
        panels: [
          { id: "input", views: ["temps"] },
          { id: "reads", views: ["today", "waiting"] },
        ],
      },
      steps: plan.steps.map((step, index) =>
        index === plan.steps.length - 1
          ? { ...step, vars: { ...step.vars, todayTemp: { t: "undef" as const } } }
          : step,
      ),
    }));
    const gate = gateOf(shown, "readable");
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("undefined");
    expect(gate?.message).toContain("`todayTemp`");
  });

  it("says what the drawn name holds at the beat that draws a hole", () => {
    // "a beat never renders undefined" left the model guessing whether to move the
    // beat or stop drawing the view. The line now shows what the name holds there,
    // so the choice is between two named options.
    const holed = withPlan((plan) => ({
      ...plan,
      steps: plan.steps.map((step, index) => {
        if (index !== 1) return step;
        const waits = step.vars.waits;
        if (waits === undefined || waits.t !== "arr") return step;
        const items = waits.items.slice();
        items[0] = { t: "undef" as const };
        return { ...step, vars: { ...step.vars, waits: { ...waits, items } } };
      }),
    }));
    const gate = gateOf(holed, "readable");
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("a beat never renders undefined, NaN or null");
    expect(gate?.message).toContain("at that beat `waits` holds [undefined");
    expect(gate?.message).toContain("or stop drawing `waits`");
  });

  it("catches a hole in a drawn array", () => {
    // An answer array filled from the far end has empty slots at the start, and
    // forEach skipped them, so a hole read as a clean beat. #977 landed this
    // way and its first five steps could not be drawn.
    const holed = withPlan((plan) => ({
      ...plan,
      steps: plan.steps.map((step, index) => {
        if (index !== 1) return step;
        const waits = step.vars.waits;
        if (waits === undefined || waits.t !== "arr") return step;
        const items = new Array(waits.items.length) as typeof waits.items;
        return { ...step, vars: { ...step.vars, waits: { ...waits, items } } };
      }),
    }));
    const gate = gateOf(holed, "readable");
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("a beat never renders undefined, NaN or null");
    expect(gate?.message).toContain("`waits`");
  });

  it("does not refuse a landing for a repeated note when the beat changed the picture", () => {
    // Every push beat of the old demo carried one boilerplate sentence. A note now has a
    // derived part, so a repeat where something moved is the model saying the same thing
    // twice rather than a beat that skipped its work; B6 holds the beat that draws nothing
    // new, so the repeat is a warning, and only when nothing drawn changed.
    const repeated = withPlan((plan) => ({
      ...plan,
      steps: plan.steps.map((step, index) =>
        index === 1 ? { ...step, note: plan.steps[0]?.note ?? "" } : step,
      ),
    }));
    const gate = gateOf(repeated, "readable");
    expect(gate?.message ?? "").not.toContain("carry the same note");
    expect((gate?.warnings ?? []).join(" ")).not.toContain("carry the same reason");
  });

  it("names the cell and the value that moved when the note repeats", () => {
    // The repair prompt promises every line carries the fix. A repeated-note line
    // used to say only that the sentence came back, so the model had to guess which
    // cell the beat was about. The line now reads the trace and names it.
    const out = unfilledNotes("stack-walk", [
      {
        i: 0,
        marker: "push",
        note: "Stack depth 1 at this beat.",
        vars: {
          stack: { t: "arr", id: "stack", items: [{ t: "num", v: 3 }] },
          i: { t: "num", v: 0 },
        },
      },
      {
        i: 1,
        marker: "pop",
        note: "Stack depth 2 at this beat.",
        vars: {
          stack: { t: "arr", id: "stack", items: [{ t: "num", v: 5 }] },
          i: { t: "num", v: 1 },
        },
      },
    ]);
    expect(out.length).toBe(1);
    expect(out[0]).toContain("between them `stack` changed: stack[0] = 5, `i` = 1");
    expect(out[0]).toContain("so the later note should name stack[0] and 5");
    expect(out[0]?.length ?? 0).toBeLessThanOrEqual(320);
  });

  it("names the collection move, not a counter that also ticked", () => {
    // #217 landed its suggestion on `i` going 0 to 1, when the set had gained a
    // value: the reader needs the value, not the counter.
    const out = unfilledNotes("hash-set", [
      {
        i: 1,
        marker: "add",
        note: "Seen 1 so far.",
        vars: {
          i: { t: "num", v: 0 },
          seen: { t: "set", id: "seen", items: [{ t: "num", v: 2 }] },
        },
      },
      {
        i: 2,
        marker: "add",
        note: "Seen 2 so far.",
        vars: {
          i: { t: "num", v: 1 },
          seen: {
            t: "set",
            id: "seen",
            items: [
              { t: "num", v: 2 },
              { t: "num", v: 3 },
            ],
          },
        },
      },
    ]);
    expect(out.length).toBe(1);
    expect(out[0]).toContain("between them `seen` changed: the new value = 3");
    expect(out[0]).toContain("so the later note should name the new value and 3");
  });

  it("catches an answer cell that changes without the note naming it", () => {
    // Two answer cells filled in one beat, and a note that says nothing about it:
    // the old pop was invisible in both the picture and the words.
    const silent = withPlan((plan) => ({
      ...plan,
      steps: plan.steps.map((step, index) => {
        if (index !== 1) return step;
        const waits = step.vars.waits;
        if (waits === undefined || waits.t !== "arr") return step;
        const items = waits.items.slice();
        items[0] = { t: "num" as const, v: 5 };
        items[1] = { t: "num" as const, v: 6 };
        return {
          ...step,
          note: "The walk moves on.",
          vars: { ...step.vars, waits: { ...waits, items } },
        };
      }),
    }));
    const gate = gateOf(silent, "readable");
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("names neither the cell nor the value");
    expect(gate?.message).toContain("`waits`");
  });

  it("catches a marker no run can reach", () => {
    const dead = OLD_SOURCE.replace("  return answer;", "  return answer;\n  // @step late");
    const gate = gateOf(withSource(dead), "reach");
    expect(gate?.ok).toBe(false);
    expect(gate?.message).toContain("no run reaches it");
  });

  it("holds the list of view value keys to the renderer", () => {
    // A new `somethingSource` on a view must be known here, or the state gate
    // reads a value the view needs as undrawn.
    const source = readFileSync("src/lib/plan.ts", "utf8");
    const keys = [...source.matchAll(/\b([a-zA-Z]+Source)\??:/g)].map((match) => match[1]);
    const missing = [...new Set(keys)].filter((key) => !VIEW_VALUE_KEYS.has(key ?? ""));
    expect(missing).toEqual([]);
  });
});

describe("the gate that would have caught a beat that changes nothing", () => {
  const SPEC = SPECS["best-time-to-buy-and-sell-stock-121"] as DemoSpec;

  /** The same problem, with a beat that only rewords the caption after the last one. */
  function withRestatement(spec: DemoSpec): DemoSpec {
    return {
      ...spec,
      approaches: spec.approaches.map((approach) => ({
        ...approach,
        build: (values: Record<string, string>) => {
          const plan = approach.build(values);
          const last = plan.steps[plan.steps.length - 1];
          return {
            ...plan,
            steps: [
              ...plan.steps,
              { ...last, i: plan.steps.length, note: "And that is the best profit." },
            ],
          };
        },
      })),
    };
  }

  it("catches a beat that draws exactly what the beat before it drew", () => {
    // The 121 defect: the caption changed and nothing on the canvas did, so the
    // Next button looked broken for that click.
    const gate = visibleGate(withRestatement(SPEC));
    expect(gate.ok).toBe(false);
    expect(gate.message).toContain("beat 10 of 10");
    expect(gate.message).toContain("none of the drawn values changed");
    expect(gate.message).toContain("fold it into the beat that moves");
  });

  it("passes on the real problem, and counts the beats it looked at", () => {
    const gate = visibleGate(SPEC);
    expect(gate.ok).toBe(true);
    expect(gate.message).toContain("every one changes a value the picture draws");
  });
});
