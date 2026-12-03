/**
 * The sandbox: run one approach's SOURCE where a mistake cannot hang the caller.
 *
 * The compiled body is executed in a fresh `node:vm` context with a wall-clock
 * timeout, so an accidental `while (true)` ends in a sentence rather than a
 * frozen process, and with a beat ceiling, so a runaway trace ends the same way.
 * Nothing here runs at import: a gate calls it, and only when it runs.
 */
import vm from "node:vm";
import { compileProgram, type RunOptions } from "../src/lib/trace";

export interface SandboxLimits {
  /** Wall clock allowed for the whole run. */
  timeoutMs?: number;
  /** Beats allowed before the run is refused. */
  maxSteps?: number;
}

export interface SandboxRun {
  /** The answer, already formatted the way the plan shows it. */
  result: string;
  /** How many beats the run recorded. */
  steps: number;
  /** The source as shown, markers removed. */
  display: string[];
}

export function runInSandbox(opts: RunOptions, limits: SandboxLimits = {}): SandboxRun {
  const timeoutMs = limits.timeoutMs ?? 1000;
  const maxSteps = limits.maxSteps ?? 500;
  const compiled = compileProgram({ ...opts, maxSteps });
  const code = [
    "(function () {",
    "  var entry = (function (__ctx, __hit) {",
    compiled.body,
    "  })(__ctx, __hit);",
    "  return entry.apply(null, __args);",
    "})()",
  ].join("\n");

  let value: unknown;
  try {
    value = vm.runInNewContext(
      code,
      { __ctx: compiled.ctx, __hit: compiled.hit, __args: opts.args },
      { timeout: timeoutMs, filename: "source.js" },
    );
  } catch (error) {
    const failure = error as { code?: string; message?: string };
    if (failure.code === "ERR_SCRIPT_EXECUTION_TIMEOUT") {
      throw new Error(
        "did not finish within " + String(timeoutMs) + " ms, which is an infinite loop or worse",
        { cause: error },
      );
    }
    throw new Error(failure.message ?? String(error), { cause: error });
  }

  const trace = compiled.finish(value);
  return { result: trace.meta.result, steps: trace.steps.length, display: compiled.display };
}
