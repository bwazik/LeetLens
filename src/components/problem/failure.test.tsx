// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CaseWorkbench } from "./CaseWorkbench";

describe("an approach that cannot draw a case is said on the page", () => {
  it("names the approach and why, instead of leaving it out", () => {
    render(
      <CaseWorkbench
        slug="x"
        fields={null}
        cases={[
          {
            input: "height = [1]",
            output: "0",
            approaches: [],
            initialId: null,
            values: null,
            failures: [{ label: "Two Pointers", message: "height: not an array" }],
          },
        ]}
      />,
    );
    const row = screen.getByRole("alert");
    expect(row.textContent).toContain("Two Pointers");
    expect(row.textContent).toContain("approach failed on this input");
    expect(row.textContent).toContain("height: not an array");
  });

  it("says nothing when every approach drew", () => {
    render(<CaseWorkbench slug="x" fields={null} cases={[{ input: "", output: "", approaches: [], initialId: null, values: null }]} />);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
