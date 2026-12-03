// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { HeapView } from "./HeapView";

describe("HeapView", () => {
  it("draws the array with an arc to each child of the root", () => {
    render(<HeapView viewId="h" label="h" values={[1, 3, 2]} size={3} />);
    expect(screen.getByTestId("heap-arc-1").getAttribute("data-from")).toBe("0");
    expect(screen.getByTestId("heap-arc-2").getAttribute("data-from")).toBe("0");
    expect(screen.getByTestId("heap-cell-2").textContent).toContain("2");
  });

  it("names the child index rule on the root's arcs", () => {
    render(<HeapView viewId="h" label="h" values={[1, 3, 2]} size={3} />);
    expect(screen.getByTestId("heap-h").textContent).toContain("2i+1");
    expect(screen.getByTestId("heap-h").textContent).toContain("2i+2");
  });

  it("marks the root and the two cells a swap touched", () => {
    render(
      <HeapView
        viewId="h"
        label="h"
        values={[2, 3, 1]}
        size={3}
        states={["", "compare", "compare"]}
      />,
    );
    expect(screen.getByTestId("heap-cell-0").getAttribute("data-root")).toBe("true");
    expect(screen.getByTestId("heap-root-h").textContent).toBe("root");
    expect(screen.getByTestId("heap-cell-1").getAttribute("data-state")).toBe("compare");
    expect(screen.getByTestId("heap-cell-2").getAttribute("data-state")).toBe("compare");
  });

  it("keeps the root marked even when a repair lights it", () => {
    render(
      <HeapView viewId="h" label="h" values={[2, 3, 5]} size={3} states={["compare", "", ""]} />,
    );
    expect(screen.getByTestId("heap-cell-0").getAttribute("data-root")).toBe("true");
    expect(screen.getByTestId("heap-cell-0").getAttribute("data-state")).toBe("compare");
    expect(screen.getByTestId("heap-root-h").textContent).toBe("root");
  });

  it("draws a cell that has left the heap as gone", () => {
    render(<HeapView viewId="h" label="h" values={[1, 3, 2, 5]} size={3} />);
    expect(screen.getByTestId("heap-cell-3").getAttribute("data-state")).toBe("gone");
  });
});
