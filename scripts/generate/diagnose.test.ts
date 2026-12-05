import { describe, expect, it } from "vitest";
import { diagnose, type Answer, type ExampleAnswers } from "./diagnose";

const a = (text: string): Answer => ({ ok: true, text });
const row = (expected: string, reference: Answer, solution: Answer): ExampleAnswers => ({
  example: 1,
  expected,
  reference,
  solutions: { one: solution },
});

describe("the three-answer table", () => {
  it("all agree: good, no findings", () => {
    const d = diagnose([row("5", a("5"), a("5"))], "exact");
    expect(d.kind).toBe("good");
    expect(d.findings).toEqual([]);
  });
  it("solution and reference agree against LeetCode: facts-suspect, so no model spend", () => {
    const d = diagnose([row("5", a("6"), a("6"))], "exact");
    expect(d.kind).toBe("facts-suspect");
    expect(d.findings[0].detail).toContain("LeetCode's expected result is 5");
  });
  it("only the solution is wrong: solution-bug, naming the approach", () => {
    const d = diagnose([row("5", a("5"), a("4"))], "exact");
    expect(d.kind).toBe("solution-bug");
    expect(d.findings[0].approach).toBe("one");
  });
  it("only the reference is wrong: reference-bug", () => {
    const d = diagnose([row("5", a("4"), a("5"))], "exact");
    expect(d.kind).toBe("reference-bug");
    expect(d.findings[0].approach).toBeUndefined();
  });
  it("all three differ: both-wrong", () => {
    expect(diagnose([row("5", a("4"), a("3"))], "exact").kind).toBe("both-wrong");
  });
});

describe("a run that threw", () => {
  it("is a solution bug when the reference matches LeetCode", () => {
    const d = diagnose([row("5", a("5"), { ok: false, error: "boom" })], "exact");
    expect(d.kind).toBe("solution-bug");
    expect(d.findings[0].detail).toContain("threw: boom");
  });
  it("is both-wrong when the reference threw as well", () => {
    const d = diagnose([row("5", { ok: false, error: "x" }, { ok: false, error: "y" })], "exact");
    expect(d.kind).toBe("both-wrong");
  });
});

describe("priority and mode", () => {
  it("reports the most serious kind first across examples", () => {
    const rows = [row("5", a("5"), a("4")), { ...row("5", a("6"), a("6")), example: 2 }];
    expect(diagnose(rows, "exact").kind).toBe("facts-suspect");
  });
  it("judges under the compare mode, so a reordered answer is good under unordered", () => {
    expect(diagnose([row("[1,2]", a("[2,1]"), a("[2,1]"))], "unordered").kind).toBe("good");
    expect(diagnose([row("[1,2]", a("[2,1]"), a("[2,1]"))], "exact").kind).toBe("facts-suspect");
  });
});
