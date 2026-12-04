import { describe, expect, it } from "vitest";
import { checkViews, viewsFile } from "./slots";

describe("the slot table", () => {
  const vars = [
    { name: "cells", type: "cells" as const },
    { name: "cols", type: "int" as const },
    { name: "marks", type: "states" as const },
    { name: "best", type: "int" as const },
  ];
  it("names the exact slot that is wrong", () => {
    const bad = [
      {
        id: "grid",
        kind: "grid" as const,
        label: "Grid",
        source: "cells",
        columns: "cols",
        states: "best",
      },
    ];
    const out = checkViews("a", vars, bad, []);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain("`grid` slot `states` is best of type int");
    const none = checkViews(
      "a",
      vars,
      [{ id: "g", kind: "grid" as const, label: "Grid", source: "cells" }],
      [],
    );
    expect(none.join("\n")).toContain("slot `columns` is empty");
  });
  it("lists the allowed types and takes texts for a grid's states", () => {
    const wrong = [
      {
        id: "g",
        kind: "grid" as const,
        label: "Grid",
        source: "cells",
        columns: "cols",
        states: "best",
      },
    ];
    expect(checkViews("a", vars, wrong, []).join(" ")).toContain(
      "one of these types in that slot: states, texts",
    );
    const texty = [...vars, { name: "words", type: "texts" as const }];
    const ok = [
      {
        id: "g",
        kind: "grid" as const,
        label: "Grid",
        source: "cells",
        columns: "cols",
        states: "words",
      },
    ];
    expect(checkViews("a", texty, ok, [{ name: "cells", view: "g" }])).toEqual([]);
  });
  it("writes views.ts from a good declaration", () => {
    const good = [
      {
        id: "grid",
        kind: "grid" as const,
        label: "Grid",
        source: "cells",
        columns: "cols",
        states: "marks",
      },
      { id: "best", kind: "scalar" as const, label: "Best", source: "best" },
    ];
    expect(checkViews("a", vars, good, [{ name: "best", view: "best" }])).toEqual([]);
    const text = viewsFile(vars, good);
    expect(text).toContain('columnsSource: "cols"');
    expect(text).toContain('canvas: "grid"');
  });
});
