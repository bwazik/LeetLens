// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { LinkedView } from "./LinkedView";

const nodes = [
  { id: "n0", label: "1" },
  { id: "n1", label: "2" },
  { id: "n2", label: "3" },
];

describe("LinkedView", () => {
  it("draws one arrow per node, pointing where the trace says", () => {
    render(<LinkedView viewId="list" label="list" nodes={nodes} next={[1, 2, -1]} />);
    expect(screen.getByTestId("arrow-n0").getAttribute("data-to")).toBe("1");
    expect(screen.getByTestId("arrow-n1").getAttribute("data-to")).toBe("2");
    expect(screen.getByTestId("arrow-n2").getAttribute("data-to")).toBe("-1");
  });

  it("draws an arrow into the null stub when a node points at nothing", () => {
    render(<LinkedView viewId="list" label="list" nodes={nodes} next={[-1, 0, 1]} />);
    expect(screen.getByTestId("list-null-list").textContent).toBe("null");
    expect(screen.getByTestId("arrow-n0").getAttribute("data-to")).toBe("-1");
    expect(screen.getByTestId("arrow-n1").getAttribute("data-to")).toBe("0");
  });

  it("labels a pointer on the node it points at, and draws none for null", () => {
    render(
      <LinkedView
        viewId="list"
        label="list"
        nodes={nodes}
        next={[1, 2, -1]}
        pointers={[
          { name: "prev", index: -1 },
          { name: "curr", index: 1 },
        ]}
      />,
    );
    expect(screen.getByTestId("list-pointer-curr").textContent).toContain("curr");
    expect(screen.queryByTestId("list-pointer-prev")).toBeNull();
  });

  it("takes any number of pointers, and only the actor is accented", () => {
    render(
      <LinkedView
        viewId="list"
        label="list"
        nodes={nodes}
        next={[1, 2, -1]}
        actor="curr"
        pointers={[
          { name: "prev", index: 0 },
          { name: "upcoming", index: 2 },
          { name: "curr", index: 1 },
        ]}
      />,
    );
    expect(screen.getByTestId("list-pointer-upcoming").textContent).toContain("upcoming");
    expect(screen.getByTestId("list-pointer-curr").getAttribute("data-actor")).toBe("true");
    expect(screen.getByTestId("list-pointer-prev").getAttribute("data-actor")).toBe("false");
    expect(screen.getByTestId("list-node-n1").getAttribute("data-state")).toBe("current");
    expect(screen.getByTestId("list-node-n0").getAttribute("data-state")).toBe("done");
  });

  it("says empty instead of drawing nothing", () => {
    render(<LinkedView viewId="list" label="list" nodes={[]} next={[]} />);
    expect(screen.getByTestId("list-list").textContent).toContain("empty");
  });
});
