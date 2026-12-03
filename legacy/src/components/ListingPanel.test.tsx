// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { ListingPanel } from "./ListingPanel";
import { PROBLEMS } from "../demos";
import { initialValues } from "../lib/demo";
import { toFilePayload } from "../lib/listing";
import type { Plan } from "../lib/plan";

const problem = PROBLEMS[0];
const plan: Plan = problem.approaches[0].build(initialValues(problem));
const committed = plan.display ? plan.display.code : plan.code;
const declaration = plan.display?.declaration ?? "const CSHARP = [";

/** The panel as the shell uses it: the edit lives above, so it can survive a rebuild. */
function Harness() {
  const [draft, setDraft] = useState<string[] | null>(null);
  return <ListingPanel plan={plan} step={plan.steps[0]} draft={draft} onDraft={setDraft} />;
}

const writeText = vi.fn(async (text: string) => text);

beforeEach(() => {
  writeText.mockClear();
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
});

function openAndEdit() {
  render(<Harness />);
  fireEvent.click(screen.getByTestId("code-toggle"));
  fireEvent.click(screen.getByTestId("code-edit"));
}

function lineBox(index: number): HTMLInputElement {
  return screen.getByTestId("code-edit-" + String(index)) as HTMLInputElement;
}

describe("the listing panel", () => {
  it("starts closed, showing only the toggle", () => {
    render(<Harness />);
    expect(screen.queryByTestId("code-line")).toBeNull();
    expect(screen.queryByTestId("scratch-badge")).toBeNull();
    fireEvent.click(screen.getByTestId("code-toggle"));
    expect(screen.getAllByTestId(/^code-/).length).toBeGreaterThan(3);
  });

  it("keeps the numbers and the highlight while the lines are editable", () => {
    openAndEdit();
    expect(lineBox(0)).toBeTruthy();
    expect(screen.getByTestId("code-active")).toBeTruthy();
    expect(screen.getByTestId("code-active").querySelector(".code__ln")?.textContent).toBeTruthy();
  });

  it("says scratch, and how many lines differ, the moment a line differs", () => {
    openAndEdit();
    expect(screen.queryByTestId("scratch-badge")).toBeNull();

    fireEvent.change(lineBox(2), { target: { value: "// something else" } });

    const badge = screen.getByTestId("scratch-badge");
    expect(badge.textContent).toContain("scratch");
    expect(badge.textContent).toContain("not saved");
    expect(badge.textContent).toContain("reload");
    expect(badge.textContent).toContain("1 line changed");
    expect(screen.getByTestId("code-changed-2")).toBeTruthy();
    expect(screen.queryByTestId("code-changed-1")).toBeNull();
  });

  it("drops the scratch state when the line is typed back", () => {
    openAndEdit();
    fireEvent.change(lineBox(2), { target: { value: "// something else" } });
    expect(screen.getByTestId("scratch-badge")).toBeTruthy();

    fireEvent.change(lineBox(2), { target: { value: committed[2] } });

    expect(screen.queryByTestId("scratch-badge")).toBeNull();
    expect(screen.queryByTestId("code-changed-2")).toBeNull();
  });

  it("copies exactly the file's own literal, quotes included", async () => {
    openAndEdit();
    fireEvent.change(lineBox(0), { target: { value: "static int[] TwoSum() { // @js:1" } });
    await act(async () => {
      fireEvent.click(screen.getByTestId("code-copy"));
    });

    const payload = writeText.mock.calls[0][0];
    const edited = committed.slice();
    edited[0] = "static int[] TwoSum() { // @js:1";
    expect(payload).toBe(toFilePayload(edited, declaration));
    expect(payload.startsWith(declaration + "\n")).toBe(true);
    expect(payload.endsWith("];\n")).toBe(true);
    expect(screen.getByTestId("code-copy").textContent).toBe("copied");
  });

  it("resets to the committed listing and takes the scratch marker with it", () => {
    openAndEdit();
    fireEvent.change(lineBox(2), { target: { value: "// something else" } });

    fireEvent.click(screen.getByTestId("code-reset"));

    expect(screen.queryByTestId("scratch-badge")).toBeNull();
    expect(lineBox(2).value).toBe(committed[2]);
    expect((screen.getByTestId("code-reset") as HTMLButtonElement).disabled).toBe(true);
  });

  it("warns when an edit drops an @js marker, because a paste would lose the highlight", () => {
    openAndEdit();
    expect(screen.queryByTestId("marker-warning")).toBeNull();

    fireEvent.change(lineBox(1), { target: { value: "    var levels = new List<IList<int>>();" } });

    expect(screen.getByTestId("marker-warning").textContent).toContain("lost");
    expect(screen.getByTestId("marker-warning").textContent).toContain("highlight");
  });
});
