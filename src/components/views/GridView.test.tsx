// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { GridView } from "./GridView";

const cells = [
  { value: "1", status: "current" },
  { value: "2", status: "land" },
  { value: "3", status: "land" },
  { value: "4", status: "current" },
];

describe("GridView", () => {
  it("draws one cell per value, in rows of the given width", () => {
    const { container } = render(<GridView viewId="g" label="matrix" columns={2} cells={cells} />);
    expect(container.querySelectorAll(".grid-cell")).toHaveLength(4);
    expect(container.querySelector(".grid-cell--current")).not.toBeNull();
  });

  it("draws no arcs when no cells are trading", () => {
    const { container } = render(<GridView viewId="g" label="matrix" columns={2} cells={cells} />);
    expect(container.querySelector(".grid-arcs")).toBeNull();
  });

  it("draws one arc per trading pair, arrowed at the cell the value lands in", () => {
    const { container } = render(
      <GridView
        viewId="g"
        label="matrix"
        columns={2}
        cells={cells}
        pairs={[
          [0, 1],
          [1, 3],
        ]}
      />,
    );
    const arcs = container.querySelectorAll(".grid-arc");
    expect(arcs).toHaveLength(2);
    expect(arcs[0].getAttribute("marker-end")).toContain("grid-arrow-g");
    expect(arcs[0].getAttribute("d")).toMatch(/^M [\d.]+ [\d.]+ Q /);
  });
});
