/**
 * execute.ts - stage S4: the B-tier, run in a child process on the existing runner.
 *
 * The child (scripts/gate-spec.ts) loads a spec problem's folder, builds the demo
 * and runs the checks. It gets an empty environment, so no key can be read, and a
 * wall clock, exactly as the legacy gate child does (generate/isolated.ts). This
 * file starts it, reads its one JSON line, and turns a failed report into what the
 * controller needs: a signature and a digest.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Diagnosis } from "./diagnose";

export interface SpecGate {
  id: string;
  gate: string;
  ok: boolean;
  message: string;
  rule?: string;
  /** True when the check could not run yet. That is not a failure and not a pass. */
  skipped?: boolean;
}

export interface SpecReport {
  id: string | null;
  ok: boolean;
  gates: SpecGate[];
  diagnosis?: Diagnosis;
}

/** Where a spec problem lives: `src/problems/<number>-<slug>`. */
export function problemDir(number: number, slug: string): string {
  return "src/problems/" + String(number) + "-" + slug;
}

export function writeProblemDir(root: string, dir: string, spec: unknown, facts: unknown): void {
  const full = path.join(root, dir);
  mkdirSync(full, { recursive: true });
  writeFileSync(path.join(full, "spec.json"), JSON.stringify(spec, null, 2) + "\n");
  writeFileSync(path.join(full, "facts.json"), JSON.stringify(facts, null, 2) + "\n");
}

export function removeProblemDir(root: string, dir: string): void {
  rmSync(path.join(root, dir), { recursive: true, force: true });
}

export function executeSpec(
  root: string,
  dir: string,
  options: { record?: boolean; readable?: boolean; timeoutMs?: number } = {},
): SpecReport {
  const run = spawnSync(
    process.execPath,
    [
      "--import",
      "tsx",
      path.join(root, "scripts", "gate-spec.ts"),
      dir,
      ...(options.record ? ["--record"] : []),
      ...(options.readable ? ["--readable"] : []),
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
  const fail = (message: string): SpecReport => ({
    id: null,
    ok: false,
    gates: [{ id: "load", gate: "load", ok: false, message }],
  });
  if (run.error || run.status !== 0)
    return fail(
      (run.error as { code?: string } | undefined)?.code === "ETIMEDOUT"
        ? "the checks did not finish in time"
        : "the check process failed: " + String(run.stderr).slice(0, 300),
    );
  const last = String(run.stdout).trim().split("\n").pop() ?? "";
  try {
    return JSON.parse(last) as SpecReport;
  } catch {
    return fail("the checks sent no result");
  }
}

/** The failed (id, rule) pairs. A gate with no rule id stands for itself. */
export function failuresOf(report: SpecReport): string[] {
  return [
    ...new Set(
      report.gates
        .filter((g) => !g.ok)
        .flatMap((g) =>
          g.rule ? g.rule.split(",").map((r) => g.id + ":" + r) : [g.id + ":" + g.gate],
        ),
    ),
  ].sort();
}

/** The same failures give the same signature, however the messages read. Empty when nothing failed. */
export function reportSignature(report: SpecReport): string {
  const pairs = failuresOf(report);
  return pairs.length === 0
    ? ""
    : createHash("sha1").update(pairs.join("|")).digest("hex").slice(0, 12);
}

/** One line per failed check for a re-draft prompt, then what the diagnosis says to repair. */
export function reportDigest(report: SpecReport, limit = 8): string[] {
  const lines = report.gates
    .filter((g) => !g.ok)
    .slice(0, limit)
    .map((g) => g.id + " " + g.gate + ": " + g.message.slice(0, 260));
  if (report.diagnosis && report.diagnosis.kind !== "good")
    lines.push(
      "diagnosis: " + report.diagnosis.kind + ". " + (report.diagnosis.findings[0]?.detail ?? ""),
    );
  return lines;
}
