import { describe, expect, it } from "vitest";
import facts11 from "../../src/problems/11-container-with-most-water/facts.json";
import { memoryTelemetry } from "../llm/telemetry";
import { RouterStopped } from "../llm/router";
import { LlmExhaustedError, type LlmClient, type LlmRequest, type LlmResult } from "../llm/types";
import { exampleBundle } from "./draft";
import { classOf, ladder, runLoop, type Attempt } from "./controller";
import { unfilledNotes } from "../gates-core";
import type { SpecReport } from "./execute";
import type { DraftBundle } from "../../src/lib/spec/schema";

const facts = facts11 as Parameters<typeof runLoop>[0]["facts"];
const good = () => JSON.stringify(exampleBundle());
const passing: SpecReport = {
  id: "x",
  ok: true,
  gates: [{ id: "B1", gate: "execute", ok: true, message: "" }],
  diagnosis: { kind: "good", findings: [] },
};
const failing = (rule = "throws"): SpecReport => ({
  id: "x",
  ok: false,
  gates: [{ id: "B1", gate: "execute", ok: false, message: "it threw", rule }],
  diagnosis: {
    kind: "solution-bug",
    findings: [
      { kind: "solution-bug", example: 1, approach: "two-pointers", detail: "solution gave 1" },
    ],
  },
});

const suspectReport = (): SpecReport => ({
  id: "x",
  ok: false,
  gates: [{ id: "B2", gate: "examples", ok: false, message: "returned abc, LeetCode says c" }],
  diagnosis: {
    kind: "facts-suspect",
    findings: [
      {
        kind: "facts-suspect",
        example: 1,
        approach: "stack-simulation",
        detail:
          "example 1: solution and reference agree on abc but LeetCode's expected result is c",
      },
    ],
  },
});

type Reply = { text: string; tier?: string } | Error;
function scripted(replies: Reply[]): LlmClient & { calls: LlmRequest[] } {
  const calls: LlmRequest[] = [];
  return {
    calls,
    async generate(request) {
      calls.push(request);
      const next = replies.shift();
      if (!next) throw new Error("the script ran out");
      if (next instanceof Error) throw next;
      const result: LlmResult = {
        text: next.text,
        provider: "p",
        model: "m",
        tier: next.tier ?? "t1",
        finishReason: "stop",
      };
      return result;
    },
  };
}
const attempt = (n: number, tier: string, sig: string, extra: Partial<Attempt> = {}): Attempt => ({
  n,
  stage: "draft",
  tier,
  check: "B",
  cls: "shape",
  violations: 3,
  rules: ["B5"],
  sig,
  digest: ["B5 band: x"],
  ...extra,
});
const deps = (client: LlmClient, extra: Partial<Parameters<typeof runLoop>[0]> = {}) => ({
  client,
  facts,
  root: "/unused",
  callBudget: 6,
  runChecks: () => passing,
  ...extra,
});
/** A draft that breaks A2: it watches a name the function does not declare. */
const brokenA2 = () => {
  const b = exampleBundle();
  b.approaches[0].watch[1] = "ghost";
  return JSON.stringify(b);
};

describe("the ladder", () => {
  it("starts with a draft", () => expect(ladder([])).toEqual({ stop: false, stage: "draft" }));
  it("repairs after the first failure", () =>
    expect(ladder([attempt(1, "t1", "a")])).toMatchObject({ stage: "repair" }));
  it("repairs while the violations fall: fewer is progress", () =>
    expect(
      ladder([attempt(1, "t1", "a", { violations: 5 }), attempt(2, "t1", "b", { violations: 3 })]),
    ).toMatchObject({ stage: "repair" }));
  it("stops when the violation count does not fall, even with a new signature", () =>
    expect(
      ladder([attempt(1, "t1", "a", { violations: 3 }), attempt(2, "t1", "b", { violations: 3 })]),
    ).toEqual({ stop: true, reason: "shape-ceiling" }));
  it("re-drafts instead of repairing while no reply has parsed", () =>
    expect(ladder([attempt(1, "t1", "a")], false)).toEqual({ stop: false, stage: "redraft" }));
  it("stops at three attempts in a class, which is the shape ceiling", () =>
    expect(
      ladder([
        attempt(1, "t1", "a", { violations: 9 }),
        attempt(2, "t1", "b", { violations: 6 }),
        attempt(3, "t1", "c", { violations: 4 }),
      ]),
    ).toEqual({ stop: true, reason: "shape-ceiling" }));
  it("stops at six attempts in all, with the ceiling of the class it is in", () =>
    expect(
      ladder([
        attempt(1, "t1", "a", { violations: 9 }),
        attempt(2, "t1", "b", { violations: 8 }),
        attempt(3, "t1", "c", { violations: 7 }),
        attempt(4, "t1", "d", { cls: "answer", rules: ["B3"], violations: 4 }),
        attempt(5, "t1", "e", { cls: "answer", rules: ["B3"], violations: 3 }),
        attempt(6, "t1", "f", { cls: "answer", rules: ["B3"], violations: 2 }),
      ]),
    ).toEqual({ stop: true, reason: "answer-ceiling" }));
  it("stops on the 4 to 5 loop: too few beats, then a beat that shows nothing new", () =>
    expect(
      ladder([
        attempt(1, "t1", "a", { rules: ["B5"], violations: 1 }),
        attempt(2, "t1", "b", { rules: ["B6"], violations: 1 }),
        attempt(3, "t1", "c", { rules: ["B5"], violations: 1 }),
      ]),
    ).toEqual({ stop: true, reason: "constraint-conflict" }));
  it("has no degraded draft and no tier ladder left to reach", () => {
    // The old reasons are gone: a run ends on a class ceiling or on the conflict.
    expect(ladder([attempt(1, "t1", "a")]).stop).toBe(false);
    expect(JSON.stringify(ladder([attempt(1, "t1", "a")]))).not.toContain("degrade");
  });
});

describe("the classes", () => {
  it("counts the picture checks as shape and the answer checks as answer", () => {
    expect(classOf([{ id: "B5" }, { id: "B6" }])).toBe("shape");
    expect(classOf([{ id: "B8" }])).toBe("shape");
    expect(classOf([{ id: "B1", rule: "layout" }])).toBe("shape");
    expect(classOf([{ id: "B2" }])).toBe("answer");
    expect(classOf([{ id: "B3" }])).toBe("answer");
    // One answer failure decides it, even beside shape failures.
    expect(classOf([{ id: "B5" }, { id: "B3" }])).toBe("answer");
  });
});

describe("the blind reference", () => {
  it("asks for the reference in its own call, after the solution passes A2 to A4", async () => {
    const seen: DraftBundle[] = [];
    const client = scripted([
      { text: good() },
      { text: JSON.stringify({ reference: ["function maxArea(height) {", "  return 0;", "}"] }) },
    ]);
    const out = await runLoop(
      deps(client, {
        blindReference: true,
        runChecks: (b) => {
          seen.push(structuredClone(b));
          return passing;
        },
      }),
    );
    expect(out.status).toBe("verified");
    expect(client.calls).toHaveLength(2);
    expect(client.calls[1].meta?.stage).toBe("reference");
    expect(client.calls[1].prompt).toContain("maxArea(height: integer[])");
    expect(client.calls[1].prompt).not.toContain("Two Pointers");
    expect(seen[0]?.reference).toEqual(["function maxArea(height) {", "  return 0;", "}"]);
  });

  it("keeps the draft's own reference when the blind call does not parse, and goes on", async () => {
    const own = exampleBundle().reference;
    const client = scripted([{ text: good() }, { text: "not json at all" }]);
    const out = await runLoop(deps(client, { blindReference: true }));
    expect(out.status).toBe("verified");
    if (out.status === "verified") expect(out.bundle.reference).toEqual(own);
    expect(client.calls).toHaveLength(2);
  });

  it("keeps one record per call, so the landed spec can say what wrote it", async () => {
    const client = scripted([
      { text: good() },
      { text: JSON.stringify({ reference: ["function maxArea(height) {", "  return 0;", "}"] }) },
    ]);
    const out = await runLoop(deps(client, { blindReference: true }));
    expect(out.status).toBe("verified");
    if (out.status === "verified")
      expect(out.records).toEqual([
        { provider: "p", model: "m", attempt: 1 },
        { provider: "p", model: "m", attempt: 1 },
      ]);
  });

  it("asks once, not once per attempt", async () => {
    let n = 0;
    const client = scripted([
      { text: good() },
      { text: JSON.stringify({ reference: ["function maxArea(height) {", "  return 0;", "}"] }) },
      { text: JSON.stringify({ pattern: "Two Pointers" }) },
    ]);
    const out = await runLoop(
      deps(client, {
        blindReference: true,
        runChecks: () => (++n === 1 ? failing() : passing),
      }),
    );
    expect(out.status).toBe("verified");
    expect(client.calls.filter((c) => c.meta?.stage === "reference")).toHaveLength(1);
  });
});

describe("the loop", () => {
  it("a good first draft is verified with one call", async () => {
    const client = scripted([{ text: good() }]);
    const out = await runLoop(deps(client));
    expect(out.status).toBe("verified");
    expect(out.calls).toBe(1);
    expect(client.calls[0].meta?.stage).toBe("draft");
  });

  it("an A1 failure with no earlier draft is re-drafted, with the parse failure in the prompt", async () => {
    const bad = JSON.parse(good());
    bad.pattern = "Dynamic Magic";
    const client = scripted([{ text: JSON.stringify(bad) }, { text: good() }]);
    const out = await runLoop(deps(client));
    expect(out.status).toBe("verified");
    expect(client.calls).toHaveLength(2);
    // The first reply never parsed, so there is no draft to patch: the second call is a
    // fresh draft, and it carries the parse failure.
    expect(client.calls[1].meta?.stage).toBe("redraft");
    expect(client.calls[1].prompt).toContain("AN EARLIER ATTEMPT FAILED");
    expect(client.calls[1].prompt).toContain("A1");
  });

  it("an A2 failure is repaired by patching only the failing field", async () => {
    const client = scripted([
      { text: brokenA2() },
      {
        text: JSON.stringify({
          approaches: [{ id: "two-pointers", watch: exampleBundle().approaches[0].watch }],
        }),
      },
    ]);
    const out = await runLoop(deps(client));
    expect(out.status).toBe("verified");
    expect(out.calls).toBe(2);
    expect(client.calls[1].meta?.stage).toBe("repair");
    expect(client.calls[1].prompt).toContain("A2/watch-undeclared at watch[");
    expect(client.calls[1].prompt).toContain("YOUR EARLIER DRAFT");
  });

  it("a facts-suspect diagnosis from a model-written reference is repaired, not a stop", async () => {
    const client = scripted([{ text: good() }, { text: good() }]);
    let seen = 0;
    const out = await runLoop({
      ...deps(client),
      runChecks: () => (seen++ === 0 ? suspectReport() : passing),
    });
    expect(out.status).toBe("verified");
    expect(client.calls).toHaveLength(2);
    expect(client.calls[1].meta?.stage).toBe("repair");
  });

  it("an exhausted ladder on that disagreement reports the signature and the disagreement", async () => {
    const client = scripted([
      { text: good(), tier: "t1" },
      { text: good(), tier: "t1" },
      { text: good(), tier: "t1" },
    ]);
    const out = await runLoop({ ...deps(client), runChecks: () => suspectReport() });
    expect(out.status).toBe("failed");
    if (out.status === "failed") {
      expect(out.reason).toBe("answer-ceiling");
      expect(out.detail).toMatch(/[0-9a-f]{12}/);
      expect(out.detail).toContain("the solution and the reference agree against LeetCode");
      expect(out.detail).toContain("LeetCode's expected result is c");
    }
  });

  it("a repeated-note line reaches the repair prompt with its fix clause", async () => {
    // A clause that only prints at landing is read by nobody. This pins the path the
    // loop takes: the readable message, its fix clause, and the repair prompt the
    // model is handed on the next call.
    const line =
      unfilledNotes("stack-walk", [
        {
          i: 0,
          marker: "push",
          note: "Stack depth 1 at this beat.",
          vars: { stack: { t: "arr", id: "stack", items: [{ t: "num", v: 3 }] } },
        },
        {
          i: 1,
          marker: "pop",
          note: "Stack depth 2 at this beat.",
          vars: { stack: { t: "arr", id: "stack", items: [{ t: "num", v: 5 }] } },
        },
      ])[0] ?? "";
    const readable: SpecReport = {
      id: "x",
      ok: false,
      gates: [{ id: "L-readable", gate: "readable", ok: false, message: line }],
      diagnosis: { kind: "good", findings: [] },
    };
    const client = scripted([{ text: good() }, { text: JSON.stringify({}) }]);
    let seen = 0;
    const out = await runLoop({
      ...deps(client),
      runChecks: () => (seen++ === 0 ? readable : passing),
    });
    expect(out.status).toBe("verified");
    expect(client.calls[1]?.meta?.stage).toBe("repair");
    expect(client.calls[1]?.prompt).toContain("between them `stack` changed: stack[0] = 5");
    expect(client.calls[1]?.prompt).toContain("so the later note should name stack[0] and 5");
  });

  it("a repair that fixes nothing stops at the shape ceiling", async () => {
    const client = scripted([
      { text: brokenA2(), tier: "t1" },
      { text: JSON.stringify({}), tier: "t1" },
      { text: good(), tier: "t1" },
    ]);
    const out = await runLoop(deps(client));
    expect(out.status).toBe("failed");
    if (out.status === "failed") expect(out.reason).toBe("shape-ceiling");
    expect(client.calls[1].meta?.stage).toBe("repair");
    expect(client.calls).toHaveLength(2);
  });

  it("a run that keeps failing the same way names the class, the count and the failures", async () => {
    const client = scripted([
      { text: brokenA2(), tier: "t1" },
      { text: JSON.stringify({}), tier: "t1" },
    ]);
    const out = await runLoop(deps(client));
    expect(out.status).toBe("failed");
    if (out.status === "failed") {
      expect(out.detail).toContain("shape ceiling");
      expect(out.detail).toContain("1 violation(s) left");
      expect(out.detail).toContain("A2/watch-undeclared at watch[");
    }
  });

  it("a B failure is repaired with the check digest and diagnosis", async () => {
    let n = 0;
    const client = scripted([
      { text: good() },
      {
        text: JSON.stringify({
          approaches: [
            { id: "two-pointers", summary: "A different summary of the same approach." },
          ],
        }),
      },
    ]);
    const out = await runLoop(deps(client, { runChecks: () => (++n === 1 ? failing() : passing) }));
    expect(out.status).toBe("verified");
    expect(client.calls[1].prompt).toContain("B1 execute: it threw");
    expect(client.calls[1].prompt).toContain("diagnosis: solution-bug");
  });

  it("facts-suspect ends the run with no more spend", async () => {
    const suspect: SpecReport = {
      id: "x",
      ok: false,
      gates: [{ id: "B2", gate: "examples", ok: false, message: "m" }],
      diagnosis: { kind: "facts-suspect", findings: [] },
    };
    const client = scripted([{ text: good() }, { text: "never sent" }]);
    const out = await runLoop(
      deps(client, { runChecks: () => suspect, referenceIsIndependent: true }),
    );
    expect(out.status).toBe("needs-owner");
    expect(client.calls).toHaveLength(1);
  });

  it("stops when the call budget is spent", async () => {
    const client = scripted([
      { text: brokenA2() },
      { text: JSON.stringify({ pattern: "Two Pointers" }) },
    ]);
    const out = await runLoop(deps(client, { callBudget: 1 }));
    expect(out.status).toBe("failed");
    if (out.status === "failed") expect(out.reason).toBe("budget");
    expect(client.calls).toHaveLength(1);
  });

  it("a provider that has nothing left ends the run as a provider failure, not a check failure", async () => {
    const client = scripted([new LlmExhaustedError(["a: 503"])]);
    const out = await runLoop(deps(client));
    expect(out.status).toBe("failed");
    if (out.status === "failed") {
      expect(out.reason).toBe("provider");
      expect(out.history).toEqual([]);
    }
  });

  it("the router's own stop (deadline) is reported as such", async () => {
    const client = scripted([new RouterStopped("deadline", "too close")]);
    const out = await runLoop(deps(client));
    if (out.status === "failed") expect(out.reason).toBe("deadline");
    else throw new Error("expected a failure");
  });

  it("records the run and each check in telemetry", async () => {
    const telemetry = memoryTelemetry();
    const client = scripted([
      { text: brokenA2() },
      {
        text: JSON.stringify({
          approaches: [{ id: "two-pointers", watch: exampleBundle().approaches[0].watch }],
        }),
      },
    ]);
    await runLoop(deps(client, { telemetry }));
    expect(telemetry.runs.size).toBe(1);
    const run = [...telemetry.runs.values()][0];
    expect(run.status).toBe("verified");
    expect(run.callsUsed).toBe(2);
    const checks = telemetry.gates.map((g) => String(g.check_id) + ":" + String(g.ok));
    expect(checks).toContain("A2-A4:false");
    expect(checks).toContain("A2-A4:true");
    expect(checks).toContain("B1:execute:true");
  });
});
