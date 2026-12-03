// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MapView } from "./MapView";

const rows = [
  { id: "seen:k:2", label: "2", detail: "0" },
  { id: "seen:k:7", label: "7", detail: "1", state: "hit" },
];

describe("MapView", () => {
  it("draws a key and its value as one row", () => {
    render(<MapView viewId="seen" label="seen" hint="Map" nodes={rows} />);
    expect(screen.getByTestId("map-seen").getAttribute("data-shape")).toBe("map");
    const row = screen.getByTestId("map-row-seen:k:2");
    expect(row.textContent).toContain("2");
    expect(row.textContent).toContain("0");
    expect(row.querySelector(".map__arrow")).toBeTruthy();
  });

  it("lights the row a lookup found, and only that row", () => {
    render(<MapView viewId="seen" label="seen" nodes={rows} />);
    const hit = screen.getByTestId("map-row-seen:k:7");
    expect(hit.className).toContain("map__row--hit");
    expect(hit.getAttribute("data-state")).toBe("hit");
    expect(screen.getByTestId("map-row-seen:k:2").className).not.toContain("map__row--hit");
  });

  it("draws a set as the same table with one column", () => {
    render(
      <MapView
        viewId="seen"
        label="seen"
        shape="set"
        nodes={[
          { id: "seen:v:a", label: "a" },
          { id: "seen:v:b", label: "b" },
        ]}
      />,
    );
    expect(screen.getByTestId("map-seen").getAttribute("data-shape")).toBe("set");
    expect(screen.getByTestId("map-seen").textContent).toContain("member");
    expect(screen.getByTestId("map-row-seen:v:a").querySelector(".map__arrow")).toBeNull();
  });

  it("says empty instead of drawing nothing", () => {
    render(<MapView viewId="seen" label="seen" nodes={[]} />);
    expect(screen.getByTestId("map-seen").textContent).toContain("empty");
  });

  it("keeps a declared map a map when it is empty", () => {
    render(<MapView viewId="seen" label="seen" nodes={[]} />);
    expect(screen.getByTestId("map-seen").getAttribute("data-shape")).toBe("map");
    expect(screen.getByTestId("map-seen").textContent).toContain("key");
    expect(screen.getByTestId("map-seen").textContent).toContain("value");
  });
});
