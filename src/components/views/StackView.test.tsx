// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { StackView } from "./StackView";

const items = [
  { id: "a", value: 3 },
  { id: "b", value: "abc" },
];

describe("StackView", () => {
  it("draws one bar per item inside a well, with the top one marked", () => {
    const { container } = render(<StackView viewId="v" label="strStack" items={items} />);
    const bars = container.querySelectorAll(".stack__item");
    expect(bars).toHaveLength(2);
    expect(bars[1].className).toContain("stack__item--top");
    expect(bars[0].className).not.toContain("stack__item--top");
    expect(container.querySelector(".stack__empty")).toBeNull();
  });

  it("shows a centred empty label instead of collapsing", () => {
    const { container } = render(<StackView viewId="v" label="strStack" items={[]} />);
    const well = container.querySelector(".stack");
    expect(well?.className).toContain("stack--empty");
    expect(container.querySelector(".stack__empty")?.textContent).toBe("empty");
  });
});
