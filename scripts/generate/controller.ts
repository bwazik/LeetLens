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
 * The attempt ladder (plan section 8.2, as revised): two classes, one cap each.
 *
 *   shape   A1, A2 to A4, the layout and adapt dry run, B8, and the picture checks B5
 *           and B6: what the draft is made of.
 *   answer  B1 to B4: whether the walk-through answers the problem.
 *
 *   first attempt                 draft
 *   the reply never parsed        re-draft: there is no draft to repair
 *   a failure that got smaller    repair: fewer violations than the last attempt in
 *                                 this class is progress, a different signature is not
 *   three attempts in a class     stop with that class's ceiling
 *   six attempts in all           stop with the ceiling of the class it is in
 *   B5 low, then B6 on the beat it added   stop with constraint-conflict: the band and
 *                                 the visible check are pulling opposite ways
 *   the same failure twice in a class      stop: no progress is not a reason to spend
 *
 * There is no degraded draft and no tier ladder: with one tier, a different attempt
 * means a different prompt, not a different provider.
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
import { draftReference } from "./reference";
import { specFromDraft, type DraftBundle } from "../../src/lib/spec/schema";

export type Stage = "draft" | "repair" | "redraft";

/** The two classes a check belongs to. The caps count them apart. */
export type Cls = "shape" | "answer";

/** One check failure in the history. Provider failures are not here: they do not move the ladder. */
export interface Attempt {
  n: number;
  stage: Stage;
  /** The router tier that answered. */
  tier: string;
  /** Which check stopped it: A1, A2-A4 or B. */
  check: "A1" | "A2-A4" | "B";
  /** The class the failure is counted in. */
  cls: Cls;
  /** How many violations the check named. Fewer than last time in this class is progress. */
  violations: number;
  /** The ids of what failed (A1, A2-A4, B5, B6, ...), for the oscillation between two of them. */
  rules: string[];
  sig: string;
  digest: string[];
  /**
   * The places where the solution and the reference agree and LeetCode's examples do
   * not. Only when the reference is not independent of the reply (see
   * ControllerDeps.referenceIsIndependent) is that worth a person's time.
   */
  disagreement?: string[];
}

export type StopReason = "shape-ceiling" | "answer-ceiling" | "constraint-conflict";

export type Step =
  | { stop: false; stage: "draft" }
  | { stop: false; stage: "repair" }
  | { stop: false; stage: "redraft" }
  | { stop: true; reason: StopReason };

/** The most attempts a class may spend, and the most a run may spend in all. */
export const CLASS_CAP = 3;
export const TOTAL_CAP = 6;

/**
 * The next step given the check failures so far. Pure.
 *
 * `hasDraft` is false while no reply has parsed yet. A repair patches the fields of an
 * earlier draft, so with no draft to patch the step is a re-draft instead.
 */
/** The gates that say what the draft is made of. Everything else says whether it answers. */
const SHAPE_GATES = new Set(["B5", "B6", "B8"]);

/**
 * Which class a failed report belongs to. A report is shape when every gate that
 * failed is one of the picture checks, or a layout or adapt rule of B1; it is answer
 * as soon as one answer check (B1 run, B2 examples, B3 differential, B4 mutation)
 * failed, because that is the one to work on.
 */
export function classOf(broken: { id: string; rule?: string }[]): Cls {
  const shape = broken.every(
    (g) => SHAPE_GATES.has(g.id) || (g.id === "B1" && /layout|adapt/.test(g.rule ?? "")),
  );
  return shape ? "shape" : "answer";
}

export function ladder(history: Attempt[], hasDraft = true): Step {
  const n = history.length;
  if (n === 0) return { stop: false, stage: "draft" };
  const last = history[n - 1]!;
  const inClass = history.filter((a) => a.cls === last.cls);
  const prev = inClass[inClass.length - 2];
  const ceiling: StopReason = last.cls === "shape" ? "shape-ceiling" : "answer-ceiling";

  // The 4 to 5 loop: the band says too few, and the beat added to satisfy it shows
  // nothing new, so the visible check rejects it and the draft goes back to too few.
  if (last.rules.includes("B5") && (prev?.rules.includes("B6") ?? false))
    return { stop: true, reason: "constraint-conflict" };
  if (n >= TOTAL_CAP || inClass.length >= CLASS_CAP) return { stop: true, reason: ceiling };
  // A changed signature is not progress; fewer violations is.
  if (prev && last.violations >= prev.violations) return { stop: true, reason: ceiling };
  if (!hasDraft) return { stop: false, stage: "redraft" };
  return { stop: false, stage: "repair" };
}

/**
 * What the owner is shown when the ladder stops: which signature, and when the
 * solution and the reference agree against LeetCode, the places they disagree with it,
 * so a person can look at the facts rather than only at the hash.
 */
export function stopDetail(reason: StopReason, history: Attempt[]): string {
  const last = history.at(-1);
  const cls = last?.cls ?? "shape";
  const lines = [
    reason === "constraint-conflict"
      ? "the beat band and the visible check are pulling opposite ways: too few beats, then a beat that shows nothing new"
      : cls +
        " ceiling: " +
        String(last?.violations ?? 0) +
        " violation(s) left after " +
        String(history.filter((a) => a.cls === cls).length) +
        " attempt(s) in this class",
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

/** One model call, as the landed spec's `generated` block records it (plan, Q8). */
export interface CallRecord {
  provider: string;
  model: string;
  attempt: number;
}

export type Outcome =
  | {
      status: "verified";
      bundle: DraftBundle;
      report: SpecReport;
      attempts: number;
      calls: number;
      /** Every call this run sent, in order. The landing writes it into `generated`. */
      records: CallRecord[];
    }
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
      reason: StopReason | "budget" | "deadline" | "provider";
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
  /**
   * Whether the reference is written by its own blind call after the solution passes
   * its static checks. On, the reference never sees the solution, so B3 compares two
   * independent answers. Off, the draft's own reference stands.
   */
  blindReference?: boolean;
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
  const records: CallRecord[] = [];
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

  let blindDone = false;
  const dir = problemDir(facts.number, facts.slug).replace("src/problems", ".scratch");
  const runChecks =
    deps.runChecks ??
    ((b: DraftBundle): SpecReport => {
      writeProblemDir(
        deps.root,
        dir,
        { schema: 1, number: facts.number, ...specFromDraft(b) },
        facts,
      );
      try {
        // The readable check runs here too: a note that repeats or a beat that draws
        // a hole is repaired while the model is in the loop, instead of refusing the
        // landing after the loop has already finished and no one can act on it.
        return executeSpec(deps.root, dir, { readable: true });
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
        result = await draft(client, facts, { attempt: n, digest });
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
    records.push({ provider: result.llm.provider, model: result.llm.model, attempt: n });
    const tier = result.llm.tier ?? result.llm.provider + "/" + result.llm.model;
    const stage: Stage = step.stage;
    const failed = (
      check: Attempt["check"],
      sig: string,
      lines: string[],
      extra: { cls: Cls; violations: number; rules: string[]; disagreement?: string[] },
    ) =>
      history.push({
        n,
        stage,
        tier,
        check,
        sig,
        digest: lines,
        cls: extra.cls,
        violations: extra.violations,
        rules: extra.rules,
        ...(extra.disagreement && extra.disagreement.length > 0
          ? { disagreement: extra.disagreement }
          : {}),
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
        {
          cls: "shape",
          violations: result.parse.issues.length,
          rules: ["A1"],
        },
      );
      continue;
    }
    bundle = result.parse.bundle;
    await gate(n, "A1", true);

    // A2-A4
    const stat = checkStatic(
      bundle,
      facts.signature,
      (facts as { examples?: { expected?: unknown }[] }).examples?.map((e) =>
        typeof e.expected === "string" ? e.expected : JSON.stringify(e.expected),
      ),
    );
    if (!stat.ok) {
      await gate(n, "A2-A4", false, stat.signature, stat.issues[0]?.message);
      failed("A2-A4", stat.signature, digestOf(stat.issues), {
        cls: "shape",
        violations: stat.issues.length,
        rules: ["A2-A4"],
      });
      continue;
    }
    await gate(n, "A2-A4", true);

    // The blind reference: once per run, after the solution has passed its static
    // checks, so B3 compares two answers that never saw each other.
    if (deps.blindReference === true && !blindDone) {
      if (calls >= callBudget)
        return finish({
          status: "failed",
          reason: "budget",
          detail: "the call budget (" + String(callBudget) + ") is spent",
          history,
          calls,
        });
      try {
        const ref = await draftReference(client, facts, n);
        calls += 1;
        records.push({ provider: ref.provider, model: ref.model, attempt: n });
        if (ref.parse.ok) {
          bundle = { ...bundle, reference: ref.parse.lines };
          blindDone = true;
        }
        await gate(
          n,
          "reference",
          ref.parse.ok,
          undefined,
          ref.parse.ok ? undefined : ref.parse.issues[0],
        );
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
    }

    // B
    const report = runChecks(bundle);
    for (const g of report.gates)
      await gate(n, g.id + ":" + g.gate, g.ok, undefined, g.ok ? undefined : g.message);
    if (report.ok)
      return finish({ status: "verified", bundle, report, attempts: n, calls, records });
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
    const broken = report.gates.filter((g) => !g.ok && !g.skipped);
    failed("B", reportSignature(report), reportDigest(report), {
      cls: classOf(broken),
      violations: broken.length,
      rules: broken.map((g) => g.id),
      ...(suspect
        ? {
            disagreement: (report.diagnosis?.findings ?? [])
              .map((finding) => finding.detail)
              .filter(Boolean),
          }
        : {}),
    });
  }
}
