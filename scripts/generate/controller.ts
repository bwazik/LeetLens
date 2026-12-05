/**
 * controller.ts - the one loop that turns a problem's facts into a verified draft.
 *
 * Draft, check, and when a check fails, repair or re-draft, until the draft passes,
 * the budget is spent, or the same failure shows up on two tiers. This is the only
 * place a retry is decided; the router decides which provider answers.
 *
 * Checks, in order, cheapest first:
 *   A1  the reply parses and obeys the closed vocabulary   (draft.ts, repair.ts)
 *   A2-A4  names, scope, markers; no model code runs        (static.ts)
 *   B   the run checks, in a child process                  (execute.ts)
 *
 * The attempt ladder (plan section 8.2):
 *   first attempt            draft
 *   a new or changed failure repair: the model sends only the fields that failed
 *   the reply never parsed   re-draft: there is no draft to repair
 *   the same failure again   re-draft on another tier, with a digest of what failed
 *   the same failure on two tiers   stop and show the owner the signature
 *   a third check failure    degrade (markers placed by code): NOT BUILT, so it stops
 * A signature is a hash of the failed (check, rule) pairs, never of message text.
 *
 * A diagnosis of "facts-suspect" ends the run with no more spend: the solution and
 * the reference agree and LeetCode's expected result is what differs.
 */
import type { LlmClient } from "../llm/types";
import { LlmExhaustedError } from "../llm/types";
import { RouterStopped } from "../llm/router";
import type { RunStatus, Telemetry } from "../llm/telemetry";
import { draft, type Facts } from "./draft";
import { MODE_TOKENS } from "../llm/modes";
import {
  executeSpec,
  problemDir,
  removeProblemDir,
  reportDigest,
  reportSignature,
  writeProblemDir,
  type SpecReport,
} from "./execute";
import { parseRepair, repairPrompt, REPAIR_SYSTEM } from "./repair";
import { checkStatic, digestOf, hashPairs } from "./static";
import type { DraftBundle } from "../../src/lib/spec/schema";

export type Stage = "draft" | "repair" | "redraft";

/** One check failure in the history. Provider failures are not here: they do not move the ladder. */
export interface Attempt {
  n: number;
  stage: Stage;
  /** The router tier that answered. */
  tier: string;
  /** Which check stopped it: A1, A2-A4 or B. */
  check: "A1" | "A2-A4" | "B";
  sig: string;
  digest: string[];
  /**
   * The places where the solution and the reference agree and LeetCode's examples do
   * not. Only when the reference is not independent of the reply (see
   * ControllerDeps.referenceIsIndependent) is that worth a person's time.
   */
  disagreement?: string[];
}

export type Step =
  | { stop: false; stage: "draft" }
  | { stop: false; stage: "repair"; fromTier: string }
  | { stop: false; stage: "redraft"; avoid: string[] }
  | { stop: true; reason: "same-signature-on-two-tiers" | "degrade-not-built" };

/**
 * The next step given the check failures so far. Pure.
 *
 * `hasDraft` is false while no reply has parsed yet. A repair patches the fields of an
 * earlier draft, so with no draft to patch the step is a re-draft instead.
 */
export function ladder(history: Attempt[], hasDraft = true): Step {
  const n = history.length;
  if (n === 0) return { stop: false, stage: "draft" };
  const last = history[n - 1];
  const prev = history[n - 2];
  if (n === 1 || prev.sig !== last.sig) {
    if (!hasDraft) return { stop: false, stage: "redraft", avoid: [] };
    return { stop: false, stage: "repair", fromTier: last.tier };
  }
  if (prev.tier !== last.tier) return { stop: true, reason: "same-signature-on-two-tiers" };
  if (n >= 3) return { stop: true, reason: "degrade-not-built" };
  return { stop: false, stage: "redraft", avoid: [last.tier] };
}

/**
 * What the owner is shown when the ladder stops: which signature, and when the
 * solution and the reference agree against LeetCode, the places they disagree with it,
 * so a person can look at the facts rather than only at the hash.
 */
export function stopDetail(
  reason: "same-signature-on-two-tiers" | "degrade-not-built",
  history: Attempt[],
): string {
  const last = history.at(-1);
  const lines = [
    reason === "same-signature-on-two-tiers"
      ? "the same failure (" + (last?.sig ?? "") + ") on two tiers"
      : "three check failures; the degraded draft (markers placed by code) is not built",
  ];
  if (last?.disagreement?.length)
    lines.push(
      "signature " +
        last.sig +
        ", and the solution and the reference agree against LeetCode: " +
        last.disagreement.slice(0, 3).join("; "),
    );
  lines.push(...(last?.digest ?? []).slice(0, 8));
  return lines.join("\n");
}

export type Outcome =
  | { status: "verified"; bundle: DraftBundle; report: SpecReport; attempts: number; calls: number }
  | {
      status: "needs-owner";
      reason: "facts-suspect";
      report: SpecReport;
      bundle: DraftBundle;
      attempts: number;
      calls: number;
    }
  | {
      status: "failed";
      reason:
        "same-signature-on-two-tiers" | "degrade-not-built" | "budget" | "deadline" | "provider";
      detail: string;
      history: Attempt[];
      calls: number;
    };

export interface ControllerDeps {
  client: LlmClient;
  facts: Facts & { number: number; slug: string };
  /** The repo root, where the child runs. */
  root: string;
  /** The most model calls this run may send. */
  callBudget: number;
  telemetry?: Telemetry;
  /**
   * Whether the draft's `reference` came from somewhere other than the reply that
   * wrote the solution. It decides what a facts-suspect diagnosis means: with an
   * independent reference, the two agreeing against LeetCode is evidence about the
   * facts, and the run stops for the owner. With the model writing both halves, the
   * same misreading appears twice, so their agreement proves nothing and the failure
   * is repaired like any other (plan risk R3). The spec path writes both in one
   * reply, so this defaults to false.
   */
  referenceIsIndependent?: boolean;
  /** Replaceable so a test need not start a child process. */
  runChecks?: (bundle: DraftBundle) => SpecReport;
}

const RUN_STATUS: Record<Outcome["status"], RunStatus> = {
  verified: "verified",
  "needs-owner": "needs-owner",
  failed: "failed",
};

export async function runLoop(deps: ControllerDeps): Promise<Outcome> {
  const { client, facts, callBudget, telemetry } = deps;
  const history: Attempt[] = [];
  let bundle: DraftBundle | undefined;
  let calls = 0;
  const runId = telemetry
    ? await telemetry.startRun({ number: facts.number, mode: "new", callBudget })
    : undefined;
  const finish = async (outcome: Outcome): Promise<Outcome> => {
    if (telemetry && runId) await telemetry.finishRun(runId, RUN_STATUS[outcome.status], calls);
    return outcome;
  };
  const gate = async (
    attempt: number,
    checkId: string,
    ok: boolean,
    signature?: string,
    message?: string,
  ) => {
    if (telemetry && runId)
      await telemetry.recordGate(runId, {
        attempt,
        checkId,
        ok,
        ...(signature ? { signature } : {}),
        ...(message ? { message: message.slice(0, 500) } : {}),
      });
  };

  const dir = problemDir(facts.number, facts.slug).replace("src/problems", ".scratch");
  const runChecks =
    deps.runChecks ??
    ((b: DraftBundle): SpecReport => {
      writeProblemDir(deps.root, dir, { schema: 1, number: facts.number, ...b }, facts);
      try {
        return executeSpec(deps.root, dir);
      } finally {
        removeProblemDir(deps.root, dir);
      }
    });

  for (;;) {
    const step = ladder(history, bundle !== undefined);
    if (step.stop)
      return finish({
        status: "failed",
        reason: step.reason,
        detail: stopDetail(step.reason, history),
        history,
        calls,
      });
    if (calls >= callBudget)
      return finish({
        status: "failed",
        reason: "budget",
        detail: "the call budget (" + String(callBudget) + ") is spent",
        history,
        calls,
      });

    const n = history.length + 1;
    const digest = history.flatMap((a) => a.digest).slice(-8);
    let result;
    try {
      if (step.stage === "draft") result = await draft(client, facts, { attempt: n });
      else if (step.stage === "redraft")
        result = await draft(client, facts, { attempt: n, digest, avoidTiers: step.avoid });
      else {
        if (!bundle) throw new Error("a repair needs an earlier draft");
        const prompt = repairPrompt(facts, bundle, history.at(-1)?.digest ?? []);
        const llm = await client.generate({
          system: REPAIR_SYSTEM,
          prompt,
          maxTokens: MODE_TOKENS.repair,
          json: true,
          meta: { stage: "repair", attempt: n },
        });
        result = { parse: parseRepair(llm.text, bundle, llm.finishReason), llm, prompt };
      }
    } catch (error) {
      if (error instanceof RouterStopped)
        return finish({
          status: "failed",
          reason: error.reason,
          detail: error.message,
          history,
          calls,
        });
      if (error instanceof LlmExhaustedError)
        return finish({
          status: "failed",
          reason: "provider",
          detail: error.message,
          history,
          calls,
        });
      throw error;
    }
    calls += 1;
    const tier = result.llm.tier ?? result.llm.provider + "/" + result.llm.model;
    const stage: Stage = step.stage;
    const failed = (
      check: Attempt["check"],
      sig: string,
      lines: string[],
      disagreement?: string[],
    ) =>
      history.push({
        n,
        stage,
        tier,
        check,
        sig,
        digest: lines,
        ...(disagreement && disagreement.length > 0 ? { disagreement } : {}),
      });

    // A1
    if (!result.parse.ok) {
      const rules = result.parse.issues.map(
        (i) => "A1:" + (i.split(":")[0].split(".").at(-1) ?? "schema"),
      );
      const sig = hashPairs(rules);
      await gate(n, "A1", false, sig, result.parse.issues[0]);
      failed(
        "A1",
        sig,
        result.parse.issues.slice(0, 8).map((i) => "A1 " + i),
      );
      continue;
    }
    bundle = result.parse.bundle;
    await gate(n, "A1", true);

    // A2-A4
    const stat = checkStatic(bundle, facts.signature);
    if (!stat.ok) {
      await gate(n, "A2-A4", false, stat.signature, stat.issues[0]?.message);
      failed("A2-A4", stat.signature, digestOf(stat.issues));
      continue;
    }
    await gate(n, "A2-A4", true);

    // B
    const report = runChecks(bundle);
    for (const g of report.gates)
      await gate(n, g.id + ":" + g.gate, g.ok, undefined, g.ok ? undefined : g.message);
    if (report.ok) return finish({ status: "verified", bundle, report, attempts: n, calls });
    const suspect = report.diagnosis?.kind === "facts-suspect";
    if (suspect && deps.referenceIsIndependent === true)
      return finish({
        status: "needs-owner",
        reason: "facts-suspect",
        report,
        bundle,
        attempts: n,
        calls,
      });
    failed(
      "B",
      reportSignature(report),
      reportDigest(report),
      suspect
        ? (report.diagnosis?.findings ?? []).map((finding) => finding.detail).filter(Boolean)
        : undefined,
    );
  }
}
