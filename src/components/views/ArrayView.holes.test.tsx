// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ArrayView } from "./ArrayView";
import { ViewSpecRenderer } from "../ViewSpecRenderer";
import { toItems } from "../../lib/trace";
import type { Step, TaggedValue } from "../../lib/trace";

function arrayOf(items: TaggedValue[]): TaggedValue {
  return { t: "arr", id: "result", items };
}

/**
 * An array built by writing from the far end (`res[res.length - 1] = ...`) has
 * no entries at the start. It reached the picture two ways: as a sparse array in
 * the plan, and as a null once the plan crossed to the client as JSON. Both used
 * to throw in the renderer; both draw an empty cell now.
 */
describe("a watched array with holes", () => {
  it("keeps one item per slot when the recorded array is sparse", () => {
    const items = toItems(arrayOf(new Array(3) as unknown as TaggedValue[]));
    expect(items).toHaveLength(3);
    expect(items.map((item) => item.value)).toEqual(["", "", ""]);
    expect(items.map((item) => item.id)).toEqual(["result:0", "result:1", "result:2"]);
  });

  it("keeps one item per slot when the holes arrive as null", () => {
    const items = toItems(
      arrayOf([{ t: "num", v: 1 }, null as unknown as TaggedValue, { t: "num", v: 9 }]),
    );
    expect(items.map((item) => item.value)).toEqual([1, "", 9]);
  });

  it("draws an empty cell rather than throwing, and the row keeps its width", () => {
    const step: Step = {
      i: 0,
      line: 1,
      marker: "start",
      note: "The answer array is filled from the right.",
      vars: {
        result: arrayOf([null as unknown as TaggedValue, { t: "num", v: 9 }]),
      },
    };
    const view = { kind: "array" as const, id: "result", label: "Result", source: "result" };
    const { container } = render(<ViewSpecRenderer view={view} step={step} instant />);
    const cells = container.querySelectorAll(".cell");
    expect(cells).toHaveLength(2);
    expect(cells[0]?.textContent).toBe("");
    expect(cells[1]?.textContent).toBe("9");
  });

  it("survives an item that reaches the component as undefined", () => {
    const items = [{ id: "a", value: 1 }, undefined as unknown as { id: string; value: number }];
    const { container } = render(<ArrayView viewId="v" items={items} />);
    const cells = container.querySelectorAll(".cell");
    expect(cells).toHaveLength(2);
    expect(cells[1]?.textContent).toBe("");
  });
});
