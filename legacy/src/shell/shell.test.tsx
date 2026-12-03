// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import VisualizerShell from "./VisualizerShell";

function type(name: string, value: string) {
  fireEvent.change(screen.getByTestId("input-" + name), { target: { value } });
}

/** Two flushes: the request settles, then the render it caused does. */
async function flush() {
  await act(async () => {});
  await act(async () => {});
}

/** The shell opens with no plan in it: the first one is measured in a worker
 *  (here, in place) and arrives a microtask later. */
async function open() {
  render(<VisualizerShell />);
  await flush();
}

async function openProblem(id: string) {
  fireEvent.click(screen.getByTestId("demo-" + id));
  await flush();
}

async function chooseApproach(id: string) {
  fireEvent.click(screen.getByTestId("approach-" + id));
  await flush();
}

async function settle() {
  await act(async () => {
    vi.advanceTimersByTime(400);
  });
  await flush();
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("editable input", () => {
  it("re-traces on the typed input and restarts at step one", async () => {
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByTestId("counter").textContent).toMatch(/3\s*\/\s*11/);

    type("s", "3[a]");
    await settle();

    expect(screen.getByTestId("plan-meta").textContent).toContain("aaa");
    expect(screen.getByTestId("counter").textContent).toMatch(/1\s*\/\s*\d+/);
    expect(screen.queryByTestId("input-error")).toBeNull();
  });

  it("keeps the last good drawing and explains bad input", async () => {
    await open();
    const before = screen.getByTestId("plan-meta").textContent;
    type("s", "2[abc");
    await settle();
    expect(screen.getByTestId("input-error").textContent).toMatch(/never closed/);
    expect(screen.getByTestId("plan-meta").textContent).toBe(before);
    expect(screen.getByTestId("note").textContent.length).toBeGreaterThan(10);
  });

  it("leaves the keyboard shortcuts alone while typing in a field", async () => {
    await open();
    const input = screen.getByTestId("input-s");
    fireEvent.keyDown(input, { key: "ArrowRight" });
    fireEvent.keyDown(input, { key: " " });
    expect(screen.getByTestId("counter").textContent).toMatch(/1\s*\/\s*11/);
  });

  it("retraces the second problem from its own two fields", async () => {
    await open();
    await openProblem("two-sum-167");
    type("numbers", "2, 7, 11, 15");
    type("target", "9");
    await settle();
    expect(screen.getByTestId("plan-meta").textContent).toContain("[1, 2]");
    expect(screen.getByTestId("counter").textContent).toMatch(/1\s*\/\s*\d+/);
  });

  it("resets the fields back to the demo default", async () => {
    await open();
    type("s", "3[a]");
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Reset input" }));
    await settle();
    expect((screen.getByTestId("input-s") as HTMLInputElement).value).toBe("2[abc]3[cd]ef");
  });
});

describe("approach chips", () => {
  it("offers one chip per approach, with the current one pressed", async () => {
    await open();
    await openProblem("two-sum-167");
    expect(screen.getByTestId("approach-two-pointers")).toBeTruthy();
    expect(screen.getByTestId("approach-brute-force")).toBeTruthy();
    expect(screen.getByTestId("approach-two-pointers").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("approach-brute-force").getAttribute("aria-pressed")).toBe("false");
  });

  it("draws no chip row at all for a problem with a single approach", async () => {
    await open();
    await openProblem("level-order-102");
    expect(screen.queryByTestId("approach-bar")).toBeNull();
    expect(screen.queryByTestId("approach-summary")).toBeNull();
  });

  it("restarts at step one and swaps the step count and the words", async () => {
    await open();
    await openProblem("two-sum-167");
    expect(screen.getByTestId("counter").textContent).toMatch(/1\s*\/\s*11/);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByTestId("counter").textContent).toMatch(/3\s*\/\s*11/);
    const noteBefore = screen.getByTestId("note").textContent;

    await chooseApproach("brute-force");

    expect(screen.getByTestId("counter").textContent).toMatch(/^1\s*\/\s*16$/);
    expect(screen.getByTestId("note").textContent).not.toBe(noteBefore);
    expect(screen.getByTestId("approach-summary").textContent).toContain("16 steps");
    expect(screen.getByTestId("approach-brute-force").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("approach-two-pointers").getAttribute("aria-pressed")).toBe("false");
  });

  it("keeps the typed input and its answer when the approach changes", async () => {
    await open();
    await openProblem("two-sum-167");
    type("numbers", "2, 7, 11, 15");
    type("target", "9");
    await settle();
    await chooseApproach("brute-force");
    expect((screen.getByTestId("input-numbers") as HTMLInputElement).value).toBe("2, 7, 11, 15");
    expect(screen.getByTestId("plan-meta").textContent).toContain("[1, 2]");
  });

  it("starts a freshly opened problem on its default approach", async () => {
    await open();
    await openProblem("decode-string-394");
    expect(screen.getByTestId("approach-stack").getAttribute("aria-pressed")).toBe("true");
    await chooseApproach("count-build");
    await openProblem("two-sum-167");
    await openProblem("decode-string-394");
    expect(screen.getByTestId("approach-stack").getAttribute("aria-pressed")).toBe("true");
  });
});

describe("scratch edit in the listing", () => {
  it("survives a rebuild, and stays marked as scratch", async () => {
    await open();
    fireEvent.click(screen.getByTestId("code-toggle"));
    fireEvent.click(screen.getByTestId("code-edit"));
    fireEvent.change(screen.getByTestId("code-edit-1"), { target: { value: "// changed" } });
    expect(screen.getByTestId("scratch-badge")).toBeTruthy();

    type("s", "3[a]");
    await settle();

    // The listing is the same file after the rebuild, so the edit is still the
    // same edit and the marker still tells him it is not saved.
    expect(screen.getByTestId("scratch-badge").textContent).toContain("not saved");
    fireEvent.click(screen.getByTestId("code-toggle"));
    expect(screen.getByTestId("code-changed-1")).toBeTruthy();
  });

  it("is dropped, not re-attached, when another approach shows a different listing", async () => {
    await open();
    await openProblem("two-sum-167");
    fireEvent.click(screen.getByTestId("code-toggle"));
    fireEvent.click(screen.getByTestId("code-edit"));
    fireEvent.change(screen.getByTestId("code-edit-1"), { target: { value: "// changed" } });
    expect(screen.getByTestId("scratch-badge")).toBeTruthy();

    await chooseApproach("brute-force");

    expect(screen.queryByTestId("scratch-badge")).toBeNull();
  });
});
