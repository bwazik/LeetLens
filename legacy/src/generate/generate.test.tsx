// @vitest-environment jsdom
/** The screen against the real handler, with a recorded model and a stub gate runner. */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { replayClient } from "../../scripts/llm/replay";
import type { GateRunner } from "../../scripts/generate/isolated";
import { formatFileBlocks } from "../../scripts/generate/files";
import { createGenerateServer } from "../../scripts/generate/server";
import { createApi, type Fetcher, type JobView } from "./api";
import { GenerateScreen } from "./GenerateScreen";
import { mkdtempSync, mkdirSync, cpSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";

afterEach(cleanup);
beforeEach(() => window.sessionStorage.clear());

const ROOT = process.cwd();
const KEY = "sk-test-SENTINEL-0123456789abcdef";
const PROPOSAL = {
  status: "proposal",
  approaches: [
    {
      id: "clear-lowest",
      label: "clear the lowest bit",
      summary: "n & (n - 1) drops the lowest set bit, so the loop runs once per 1.",
      walk: "The row of bits loses one 1 per beat until it is empty.",
      canvas: "array",
      rail: ["scalar"],
      beats: 6,
      state: [
        { name: "bits", kind: "row", view: "array" },
        { name: "n", kind: "scalar", view: "scalar" },
      ],
    },
    {
      id: "shift",
      label: "read and shift",
      summary: "Read the lowest bit, shift right, repeat for every bit position.",
      walk: "A pointer reads each bit position of the row from the low end.",
      canvas: "array",
      rail: ["scalar"],
      beats: 10,
      state: [
        { name: "bits", kind: "row", view: "array" },
        { name: "n", kind: "scalar", view: "scalar" },
      ],
    },
  ],
  fields: ["n"],
  examples: [{ input: { n: "11" }, result: "3" }],
};
const NEEDS = {
  status: "needs-view",
  reason: "The state is a graph with weighted edges, which no existing view draws.",
  missing: "a weighted graph view",
};

function files(): Record<string, string> {
  const dir = path.join(ROOT, "src/demos/numberOf1Bits191");
  return Object.fromEntries(
    readdirSync(dir)
      .filter((n) => n !== "provenance.ts" && n !== "examples.ts")
      .map((n) => [n, readFileSync(path.join(dir, n), "utf8")]),
  );
}

function setup(replies: string[], runGates: GateRunner, mode: "live" | "replay" = "replay") {
  const dir = mkdtempSync(path.join(tmpdir(), "screen-"));
  mkdirSync(path.join(dir, "src", "demos"), { recursive: true });
  for (const name of ["index.ts", "patterns.ts"])
    cpSync(path.join(ROOT, "src", "demos", name), path.join(dir, "src", "demos", name));
  const handler = createGenerateServer({
    root: dir,
    mode,
    tiers: ["recorded replies"],
    client: () => replayClient(replies),
    secrets: [KEY],
    runGates,
    changed: () => [],
    patterns: ["bit-manipulation"],
    today: () => "2026-12-02",
    modelFolder: () => "(example)",
  });
  const seen: Array<{ url: string; body: string }> = [];
  const fetcher: Fetcher = async (url, init) => {
    const body = typeof init?.body === "string" ? init.body : "";
    seen.push({ url, body });
    const headers = Object.fromEntries(
      Object.entries((init?.headers as Record<string, string>) ?? {}),
    );
    const res = await handler.handle({
      method: init?.method ?? "GET",
      path: url.replace("/__generate", ""),
      headers: { host: "localhost:5173", ...headers },
      body: body ? (JSON.parse(body) as unknown) : undefined,
      remote: "127.0.0.1",
    });
    return new Response(JSON.stringify(res.json), { status: res.status });
  };
  render(<GenerateScreen api={createApi(fetcher)} pollMs={10} />);
  return { seen, done: () => rmSync(dir, { recursive: true, force: true }) };
}

function fillProblem() {
  fireEvent.change(screen.getByTestId("gen-number"), { target: { value: "9191" } });
  fireEvent.change(screen.getByTestId("gen-title"), { target: { value: "Fixture Bits" } });
  fireEvent.change(screen.getByTestId("gen-statement"), { target: { value: "Count the 1 bits." } });
}

const passes: GateRunner = () => ({
  ok: true,
  gates: [{ gate: "contract", ok: true, message: "fine" }],
});

describe("generate screen", () => {
  it("runs the whole flow: propose, pick, confirm, run, passed", async () => {
    const { seen, done } = setup([JSON.stringify(PROPOSAL), formatFileBlocks(files())], passes);
    await screen.findByText(/Answering from a recording/);
    fillProblem();
    fireEvent.click(screen.getByTestId("gen-propose"));
    await screen.findByTestId("gen-approach-clear-lowest");
    expect(screen.getByText(/loop runs once per 1/)).toBeTruthy();
    // a person picks one approach and fixes an example
    fireEvent.click(screen.getByTestId("gen-approach-shift"));
    expect((screen.getByTestId("gen-run") as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByTestId("gen-example-0-result"), { target: { value: "3" } });
    fireEvent.click(screen.getByTestId("gen-confirm-examples"));
    fireEvent.click(screen.getByTestId("gen-run"));
    const outcome = await screen.findByTestId("gen-outcome", undefined, { timeout: 5000 });
    expect(outcome.textContent).toContain("Gates passed");
    expect(screen.getByTestId("gen-files").textContent).toContain("index.ts");
    const run = seen.find((s) => s.url.endsWith("/run"));
    expect(JSON.parse(run?.body ?? "{}")).toMatchObject({ pick: ["clear-lowest"] });
    // nothing key-shaped went either way
    expect(JSON.stringify(seen)).not.toContain(KEY);
    done();
  });

  it("shows a needs-view stop as a plain message and offers no run", async () => {
    const { done } = setup([JSON.stringify(NEEDS)], passes);
    await screen.findByText(/Answering from a recording/);
    fillProblem();
    fireEvent.click(screen.getByTestId("gen-propose"));
    const note = await screen.findByTestId("gen-needs-view");
    expect(note.textContent).toContain("weighted graph view");
    expect(screen.queryByTestId("gen-run")).toBeNull();
    done();
  });

  it("shows the failing gate and the try count when the run fails", async () => {
    const bad: GateRunner = () => ({
      ok: false,
      gates: [{ gate: "differential", ok: false, message: "beat 4 disagrees" }],
    });
    const { done } = setup(
      [
        JSON.stringify(PROPOSAL),
        formatFileBlocks(files()),
        formatFileBlocks(files()),
        formatFileBlocks(files()),
      ],
      bad,
    );
    await screen.findByText(/Answering from a recording/);
    fillProblem();
    fireEvent.click(screen.getByTestId("gen-propose"));
    await screen.findByTestId("gen-approach-clear-lowest");
    fireEvent.click(screen.getByTestId("gen-confirm-examples"));
    fireEvent.click(screen.getByTestId("gen-run"));
    await waitFor(() => expect(screen.getByTestId("gen-outcome")).toBeTruthy(), { timeout: 5000 });
    expect(screen.getByTestId("gen-outcome").textContent).toMatch(/Failed after \d+ tries/);
    expect(screen.getByTestId("gen-reason").textContent).toContain("differential");
    done();
  });

  it("needs the go-ahead box in live mode before it can ask", async () => {
    const { done } = setup([JSON.stringify(PROPOSAL)], passes, "live");
    await waitFor(() => expect(screen.getByTestId("gen-mode").textContent).toMatch(/Live/));
    fillProblem();
    expect((screen.getByTestId("gen-propose") as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByTestId("gen-go"));
    expect((screen.getByTestId("gen-propose") as HTMLButtonElement).disabled).toBe(false);
    done();
  });
});

describe("deleting a registered problem from the screen", () => {
  const MATCH = {
    folder: "evaluateReversePolishNotation150",
    id: "evaluate-reverse-polish-notation-150",
    label: "150 · Evaluate Reverse Polish Notation",
    pattern: "Design",
    emptiesPattern: false,
    removable: true,
    removes: [
      "the folder src/demos/evaluateReversePolishNotation150/ and every file in it",
      "its 4 golden files in src/demos/__golden__/",
    ],
  };

  function fakeApi(state: { present: boolean; removed: string[]; removalIds: string[] }) {
    return {
      status: async () => ({ mode: "replay" as const, tiers: [], patterns: [], busy: false }),
      propose: async () => {
        throw new Error("not used");
      },
      run: async () => {
        throw new Error("not used");
      },
      job: async () => {
        throw new Error("not used");
      },
      registered: async () => (state.present ? [MATCH] : []),
      register: async (folder: string, id: string, pattern: string) => ({
        registered: true,
        folder,
        id,
        pattern,
      }),
      remove: async (id: string, removalId: string) => {
        state.removed.push(id);
        state.removalIds.push(removalId);
        state.present = false;
        return removalId;
      },
      removal: async (id: string) => ({
        id,
        state: "done" as const,
        removed: MATCH.id,
        removes: MATCH.removes,
      }),
    };
  }

  it("shows the delete, says what goes, removes only on the second click, then frees the number", async () => {
    const state = { present: true, removed: [] as string[], removalIds: [] as string[] };
    render(<GenerateScreen api={fakeApi(state)} />);
    fireEvent.change(screen.getByTestId("gen-number"), { target: { value: "150" } });
    fireEvent.change(screen.getByTestId("gen-title"), {
      target: { value: "Evaluate Reverse Polish Notation" },
    });
    await screen.findByTestId("gen-registered");
    // A run for a problem that is already here is not offered.
    expect((screen.getByTestId("gen-propose") as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByTestId("gen-delete"));
    const confirm = screen.getByTestId("gen-delete-confirm");
    expect(confirm.textContent).toContain("src/demos/evaluateReversePolishNotation150/");
    expect(confirm.textContent).toContain("4 golden files");
    expect(state.removed).toEqual([]);

    fireEvent.click(screen.getByTestId("gen-delete-no"));
    expect(screen.queryByTestId("gen-delete-confirm")).toBeNull();
    expect(state.removed).toEqual([]);

    fireEvent.click(screen.getByTestId("gen-delete"));
    fireEvent.click(screen.getByTestId("gen-delete-yes"));
    await screen.findByTestId("gen-removed");
    expect(state.removed).toEqual(["evaluate-reverse-polish-notation-150"]);
    await waitFor(() => expect(screen.queryByTestId("gen-registered")).toBeNull());
    await waitFor(() =>
      expect((screen.getByTestId("gen-propose") as HTMLButtonElement).disabled).toBe(false),
    );
  });

  it("keeps what was typed and collects the removal after the page reloads", async () => {
    // What a reload leaves behind: the draft, and the removal the server is finishing.
    window.sessionStorage.setItem(
      "leetlens.generate.draft",
      JSON.stringify({
        numberText: "150",
        title: "Evaluate Reverse Polish Notation",
        statement: "",
      }),
    );
    window.sessionStorage.setItem(
      "leetlens.generate.removal",
      JSON.stringify({
        removalId: "removal-abc123",
        label: "Evaluate Reverse Polish Notation",
        id: "evaluate-reverse-polish-notation-150",
      }),
    );
    const state = { present: false, removed: [] as string[], removalIds: [] as string[] };
    render(<GenerateScreen api={fakeApi(state)} />);

    expect((screen.getByTestId("gen-number") as HTMLInputElement).value).toBe("150");
    expect((screen.getByTestId("gen-title") as HTMLInputElement).value).toBe(
      "Evaluate Reverse Polish Notation",
    );
    await screen.findByTestId("gen-removed");
    expect(screen.getByTestId("gen-removed").textContent).toContain("Removed");
    expect(window.sessionStorage.getItem("leetlens.generate.removal")).toBeNull();
    await waitFor(() =>
      expect((screen.getByTestId("gen-propose") as HTMLButtonElement).disabled).toBe(false),
    );
    expect((screen.getByTestId("gen-number") as HTMLInputElement).value).toBe("150");
  });

  it("shows a failed removal after a reload, and keeps it until it is dismissed", async () => {
    window.sessionStorage.setItem(
      "leetlens.generate.outcome",
      JSON.stringify({
        kind: "failed",
        text: "Delete failed. src/demos/structure.test.ts does not map minStack155 in the shape this reads.",
      }),
    );
    const state = { present: false, removed: [] as string[], removalIds: [] as string[] };
    render(<GenerateScreen api={fakeApi(state)} />);
    const note = await screen.findByTestId("gen-error");
    expect(note.textContent).toContain("src/demos/structure.test.ts");
    fireEvent.change(screen.getByTestId("gen-number"), { target: { value: "151" } });
    expect(screen.getByTestId("gen-error").textContent).toContain("src/demos/structure.test.ts");
    fireEvent.click(screen.getByTestId("gen-dismiss"));
    expect(screen.queryByTestId("gen-error")).toBeNull();
    expect(window.sessionStorage.getItem("leetlens.generate.outcome")).toBeNull();
  });
});

describe("what a run leaves behind", () => {
  const PASSED = {
    status: "passed" as const,
    id: "fixture-bits-9191",
    folder: "fixtureBits9191",
    attempts: 1,
    gates: "contract",
    files: ["index.ts"],
  };

  /** The job the dev server still holds, and a recording of what the screen asks of it. */
  function outcomeApi(
    job: JobView,
    onRegister: (folder: string, id: string, pattern: string) => void,
  ) {
    return {
      status: async () => ({
        mode: "replay" as const,
        tiers: [],
        patterns: ["Bit Manipulation"],
        busy: false,
      }),
      propose: async () => {
        throw new Error("not used");
      },
      run: async () => {
        throw new Error("not used");
      },
      job: async () => job,
      registered: async () => [],
      register: async (folder: string, id: string, pattern: string) => {
        onRegister(folder, id, pattern);
        return { registered: true, folder, id, pattern };
      },
      remove: async () => {
        throw new Error("not used");
      },
      removal: async () => {
        throw new Error("not used");
      },
    };
  }

  it("shows the outcome after the reload that registration causes", async () => {
    // Registering rewrites the registry, which reloads the page while the job runs.
    window.sessionStorage.setItem("leetlens.generate.job", JSON.stringify({ jobId: "job-1" }));
    const api = outcomeApi(
      { id: "job-1", state: "passed", result: { ...PASSED, registered: true } },
      () => undefined,
    );
    render(<GenerateScreen api={api} pollMs={10} />);
    const outcome = await screen.findByTestId("gen-outcome");
    expect(outcome.textContent).toContain("It is registered, so it is on the home page.");
    expect(screen.getByTestId("gen-home-link").getAttribute("href")).toBe("/");
  });

  it("puts a folder that passed but was never listed onto the home page", async () => {
    window.sessionStorage.setItem("leetlens.generate.job", JSON.stringify({ jobId: "job-2" }));
    const added: string[][] = [];
    let went = "";
    const api = outcomeApi(
      { id: "job-2", state: "passed", result: { ...PASSED, registered: false } },
      (...args: [string, string, string]) => added.push(args),
    );
    render(<GenerateScreen api={api} pollMs={10} goHome={(url) => (went = url)} />);

    await screen.findByTestId("gen-not-on-home");
    expect(screen.getByTestId("gen-outcome").textContent).toContain("It is not on the home page");
    expect((screen.getByTestId("gen-add-home") as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(screen.getByTestId("gen-outcome-pattern"), {
      target: { value: "Bit Manipulation" },
    });
    fireEvent.click(screen.getByTestId("gen-add-home"));

    await waitFor(() =>
      expect(added).toEqual([["fixtureBits9191", "fixture-bits-9191", "Bit Manipulation"]]),
    );
    // The home page is the proof, so that is where it goes afterwards.
    await waitFor(() => expect(went).toBe("/"));
    expect(window.sessionStorage.getItem("leetlens.generate.job")).toBeNull();
  });

  it("forgets a job the dev server no longer knows, instead of showing an error", async () => {
    window.sessionStorage.setItem("leetlens.generate.job", JSON.stringify({ jobId: "job-gone" }));
    const api = {
      ...outcomeApi({ id: "job-gone", state: "running" }, () => undefined),
      job: async (): Promise<JobView> => {
        throw new Error("no such job");
      },
    };
    render(<GenerateScreen api={api} pollMs={10} />);
    await screen.findByTestId("gen-propose");
    expect(screen.queryByTestId("gen-error")).toBeNull();
    expect(window.sessionStorage.getItem("leetlens.generate.job")).toBeNull();
  });
});
