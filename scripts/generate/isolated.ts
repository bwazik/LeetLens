/**
 * The sandbox for model-written files: a child process with an empty
 * environment (so no API key can be read), a wall clock, and a bounded output.
 * The files are imported there, never in the process that holds the keys.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import type { GateResult } from "../gates-core";

export interface GateReport {
  ok: boolean;
  gates: GateResult[];
}

/** What the folder must be called, so a mismatch is named before any gate runs. */
export interface FolderExpect {
  id: string;
  approaches: string[];
  fields: string[];
  /** The structures the proposal promised, by approach id: the demo must draw them all. */
  state?: Record<string, Array<{ name: string; kind: string; view: string }>>;
  /** Approaches the folder already had, which the state rules do not reach. */
  exempt?: string[];
}

export type GateRunner = (folder: string, expect?: FolderExpect) => GateReport;

export function isolatedGates(root: string, options: { timeoutMs?: number } = {}): GateRunner {
  return (folder, expect) => {
    const run = spawnSync(
      process.execPath,
      [
        "--import",
        "tsx",
        path.join(root, "scripts", "gate-folder.ts"),
        folder,
        "--record",
        ...(expect
          ? [
              "--id=" + expect.id,
              "--approaches=" + expect.approaches.join(","),
              "--fields=" + expect.fields.join(","),
              ...(expect.state ? ["--state=" + JSON.stringify(expect.state)] : []),
              ...(expect.exempt?.length ? ["--exempt=" + expect.exempt.join(",")] : []),
            ]
          : []),
      ],
      {
        cwd: root,
        // Only what node needs to start. No keys, no tokens, nothing from the parent.
        env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", NODE_ENV: "test" },
        encoding: "utf8",
        timeout: options.timeoutMs ?? 180_000,
        maxBuffer: 4_000_000,
      },
    );
    if (run.error || run.status !== 0) {
      const why =
        (run.error as { code?: string } | undefined)?.code === "ETIMEDOUT"
          ? "the gates did not finish in time"
          : "the gate process failed: " + String(run.stderr).slice(0, 300);
      return { ok: false, gates: [{ gate: "load", ok: false, message: why }] };
    }
    const lastLine = String(run.stdout).trim().split("\n").pop() ?? "";
    try {
      return JSON.parse(lastLine) as GateReport;
    } catch {
      return {
        ok: false,
        gates: [{ gate: "load", ok: false, message: "the gates sent no result" }],
      };
    }
  };
}

/** One short line for the provenance record: `contract ok, csharp skip, ...`. */
export function gateLine(gates: GateResult[]): string {
  return gates
    .map((gate) => gate.gate + " " + (gate.skipped ? "skip" : gate.ok ? "ok" : "FAIL"))
    .join(", ");
}
