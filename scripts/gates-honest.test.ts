import { describe, expect, it } from "vitest";
import { emptyPanels, unfilledNotes } from "./gates-core";

const step = (i: number, note: string) => ({ i, marker: "m", note });

describe("notes that are not filled in", () => {
  it("fails a blank, a question mark, a placeholder and a bare undefined", () => {
    expect(unfilledNotes("a", [step(0, "The bottom-right cell is  so far.")]).length).toBe(1);
    expect(unfilledNotes("a", [step(0, "The answer so far is ?.")]).length).toBe(1);
    expect(unfilledNotes("a", [step(0, "Took {taken} at 3.")]).length).toBe(1);
    expect(unfilledNotes("a", [step(0, "It holds undefined.")]).length).toBe(1);
  });
  it("fails a note that is the last one with one number changed", () => {
    const out = unfilledNotes("a", [step(0, "Row 1 is filled."), step(1, "Row 2 is filled.")]);
    expect(out.length).toBe(1);
  });
  it("passes notes that name different values", () => {
    expect(
      unfilledNotes("a", [
        step(0, "Cell [1][1]: h and r differ, so it is 1 + 0 = 1."),
        step(1, "Cell [1][2]: h and o differ, so it is 1 + 1 = 2."),
      ]),
    ).toEqual([]);
  });
});

describe("panels that draw nothing", () => {
  const plan = (views: never[], vars: Record<string, unknown>) =>
    ({ views, steps: [{ vars }, { vars }] }) as never;
  it("fails a map view fed an array of rows, and a grid with no column count", () => {
    const map = { kind: "map", id: "need", label: "need", source: "need" } as never;
    const arr = { t: "arr", id: "need", items: [{ t: "num", v: 1 }] };
    expect(emptyPanels("a", plan([map], { need: arr })).length).toBeGreaterThan(0);
    const grid = {
      kind: "grid",
      id: "t",
      label: "t",
      source: "t",
      columnsSource: "t",
      statesSource: "t",
    } as never;
    expect(emptyPanels("a", plan([grid], { t: arr })).length).toBeGreaterThan(0);
  });
});
