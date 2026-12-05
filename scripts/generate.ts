#!/usr/bin/env tsx
/**
 * The generator. Four commands:
 *   npm run generate -- propose  --number 191 --title "Number of 1 Bits" [--statement-file f]
 *   npm run generate -- scaffold --number 191 --title "Number of 1 Bits" --approaches a,b
 *   npm run generate -- scope    --number 191 --title "Number of 1 Bits"
 *   npm run generate -- run      --number N --title T --proposal p.json --pick a,b --examples e.json
 *                                [--pattern "Bit Manipulation"] [--merge] (--replay r.json | --live-go-ahead)
 *
 * --merge adds the picked approaches to the problem folder that already exists
 * instead of writing a new one: its files are kept, the pipeline seeds the new
 * approach file from the proposal and registers it in index.ts itself, the model
 * fills in the walk, and the gates judge the whole folder again. A merge asks the
 * strong model first (OPENCODE_MERGE_MODEL).
 *
 * `run` writes the folder, runs the gates in a child process, retries at most twice
 * and enters the registry only on a pass and only when --pattern is given. It spends
 * credit only with --live-go-ahead, which is for after the owner has said go. With
 * --replay it answers from a recording and spends nothing. With neither it prints
 * what it would do. Keys come from OPENCODE_API_KEY, GEMINI_API_KEY and
 * GROQ_API_KEY in the environment.
 *
 * `run --mode spec` is the spec path and the old flow above stays the default. It
 * fetches the problem's facts from LeetCode, drafts and repairs through the
 * controller, and lands the verified draft: facts.json and spec.json in
 * src/problems/<number>-<slug>, the recorded goldens, and the generated index.
 * Without --live-go-ahead it fetches the facts and prints what it would do, so a
 * dry run spends nothing.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { chainFromEnv } from "./llm/chain";
import { replayClient } from "./llm/replay";
import { RUN_CALL_BUDGET, selectClient } from "./llm/select";
import { supabaseRest, supabaseTelemetry } from "./llm/telemetry";
import type { CallRecord } from "./llm/router";
import { runLoop } from "./generate/controller";
import { checkOutcomes, landProblem } from "./generate/land";
import { runPipeline, type GatesEvent } from "./generate/pipeline";
import { isolatedGates } from "./generate/isolated";
import { exampleFolder, MODEL_FOLDER } from "./generate/write";
import { changedPaths, checkScope } from "./generate/scope";
import { Proposal } from "./generate/proposal";
import { Examples } from "./generate/examples";
import { namesFor, scaffoldProblem } from "./generate/scaffold";
import { propose } from "./generate/propose";
import { fetchQuestion } from "./leetcode/facts-cli";
import { fetchLeetCodeText } from "./generate/leetcode";
import { factsFromQuestion } from "./leetcode/facts";
import { slugFor } from "./leetcode/slugs";

/**
 * `run --mode spec`: facts from LeetCode, the controller, then the land step. The
 * facts fetch is a public read and happens even in a dry run; the model is only
 * called with --live-go-ahead, and nothing is written until the draft verifies.
 */
async function runSpec(input: {
  root: string;
  number: number;
  pattern?: string;
  replay?: string;
  live: boolean;
  /** The checks the owner has accepted as skipped, by id. */
  acceptSkips?: string[];
}): Promise<void> {
  const row = slugFor(input.number);
  const facts = factsFromQuestion(await fetchQuestion(row.slug), new Date().toISOString());
  // LeetCode's own words, fetched once: the statement goes into the draft prompt, and
  // the same text lands as content.json for the row. A failed fetch costs the prompt
  // its prose, not the run.
  const text = await fetchLeetCodeText(row.slug);
  const dir = "src/problems/" + String(input.number) + "-" + row.slug;
  if (!input.live && !input.replay) {
    const tiers = chainFromEnv(process.env as unknown as Parameters<typeof chainFromEnv>[0]);
    console.log(
      "dry run, nothing sent. Would draft " +
        row.slug +
        "-" +
        String(input.number) +
        " (" +
        facts.title +
        ") from " +
        String(facts.examples.length) +
        " examples through " +
        (tiers.map((tier) => tier.name).join(" > ") || "no configured tier") +
        ", check it, then land " +
        dir +
        (input.pattern ? " under " + input.pattern : " with no pattern") +
        ". Add --live-go-ahead only after the owner has said go, or --replay <file> to use a recording.",
    );
    process.exit(3);
  }
  const client = input.replay
    ? replayClient(JSON.parse(readFileSync(input.replay, "utf8")))
    : selectClient(process.env as unknown as Parameters<typeof selectClient>[0]);
  // A new draft gets its default input from the picker; the gate child reads this.
  process.env.LEETLENS_PICK_INPUT = "1";
  const outcome = await runLoop({
    client,
    facts: {
      ...facts,
      number: input.number,
      slug: row.slug,
      statement: text?.statement,
      explanations: text?.explanations,
    },
    root: input.root,
    callBudget: RUN_CALL_BUDGET,
    // The reference is written by its own blind call: B3 compares two answers that
    // never saw each other, instead of one reply agreeing with itself.
    blindReference: true,
  });
  if (outcome.status !== "verified") {
    console.log(JSON.stringify(outcome, null, 2));
    process.exit(1);
  }
  const checks = checkOutcomes(outcome.report);
  // The plan's `generated` block (Q8). No run id yet: the spec path writes no telemetry
  // row, so the field is empty rather than made up.
  const generated = {
    runId: "",
    calls: outcome.records,
    checks: {
      passed: checks.filter((check) => check.outcome === "pass").length,
      skipped: checks.filter((check) => check.outcome === "skipped").length,
    },
  };
  let landed: ReturnType<typeof landProblem>;
  try {
    landed = landProblem({
      root: input.root,
      number: input.number,
      slug: row.slug,
      bundle: outcome.bundle,
      facts,
      text,
      ...(input.pattern ? { pattern: input.pattern } : {}),
      ...(input.acceptSkips && input.acceptSkips.length > 0
        ? { acceptSkips: input.acceptSkips }
        : {}),
      generated,
      today: new Date().toISOString().slice(0, 10),
    });
  } catch (error) {
    // A refused landing is a result, not a crash: the run's JSON says what was
    // skipped and why nothing landed, so the owner can accept the skip by name.
    console.log(
      JSON.stringify(
        {
          status: "refused",
          reason: String((error as Error).message ?? error),
          attempts: outcome.attempts,
          calls: outcome.calls,
          checks,
          skipped: checkOutcomes(outcome.report)
            .filter((check) => check.outcome === "skipped")
            .map((check) => check.id),
          report: outcome.report,
        },
        null,
        2,
      ),
    );
    process.exit(1);
  }
  console.log(
    JSON.stringify(
      {
        status: "landed",
        attempts: outcome.attempts,
        calls: outcome.calls,
        ...landed,
        checks: checkOutcomes(outcome.report),
        report: outcome.report,
      },
      null,
      2,
    ),
  );
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const flag = (name: string) => {
    const at = rest.indexOf("--" + name);
    return at >= 0 ? rest[at + 1] : undefined;
  };
  const number = Number(flag("number"));
  // Empty rather than undefined, so a spec run needs no --title: LeetCode has it.
  const title = flag("title") ?? "";
  const mode = flag("mode") ?? "legacy";
  if (mode !== "legacy" && mode !== "spec") {
    console.error('--mode takes "spec". The old flow is the default and needs no flag.');
    process.exit(2);
  }
  // On the spec path the title is LeetCode's own, so --title is not asked for.
  const needsTitle = !(command === "run" && mode === "spec");
  if (
    !["propose", "scaffold", "scope", "run"].includes(command) ||
    !number ||
    (needsTitle && !title)
  ) {
    console.error(
      'usage: npm run generate -- <propose|scaffold|scope|run> --number N --title "Title"' +
        '\n       npm run generate -- run --mode spec --number N [--pattern "Pattern"] --live-go-ahead',
    );
    process.exit(2);
  }

  try {
    if (command === "propose") {
      const tiers = chainFromEnv(process.env as unknown as Parameters<typeof chainFromEnv>[0]);
      if (tiers.length === 0) {
        console.error("no key set: OPENCODE_API_KEY, GEMINI_API_KEY or GROQ_API_KEY");
        process.exit(2);
      }
      const file = flag("statement-file");
      const statement = file ? readFileSync(file, "utf8") : undefined;
      const outcome = await propose(
        selectClient(process.env as unknown as Parameters<typeof selectClient>[0]),
        { number, title, statement },
      );
      console.log(JSON.stringify(outcome, null, 2));
    } else if (command === "scaffold") {
      const approaches = (flag("approaches") ?? "").split(",").filter(Boolean);
      const made = scaffoldProblem(process.cwd(), {
        number,
        title,
        approaches,
        verified: new Date().toISOString().slice(0, 10),
      });
      console.log("created " + made.dir + " for " + made.id);
    } else if (command === "run" && mode === "spec") {
      await runSpec({
        root: process.cwd(),
        number,
        live: rest.includes("--live-go-ahead"),
        ...(flag("pattern") ? { pattern: flag("pattern") as string } : {}),
        ...(flag("replay") ? { replay: flag("replay") as string } : {}),
        ...(flag("accept-skips")
          ? {
              acceptSkips: (flag("accept-skips") as string)
                .split(",")
                .map((id) => id.trim())
                .filter(Boolean),
            }
          : {}),
      });
    } else if (command === "run") {
      const proposal = Proposal.parse(JSON.parse(readFileSync(flag("proposal") ?? "", "utf8")));
      if (proposal.status !== "proposal")
        throw new Error("that proposal is a needs-view stop; there is nothing to build");
      const pick = (flag("pick") ?? "").split(",").filter(Boolean);
      const approaches = pick.map((id) => {
        const found = proposal.approaches.find((approach) => approach.id === id);
        if (!found) throw new Error("the proposal has no approach " + id);
        return found;
      });
      if (approaches.length === 0) throw new Error("--pick names no approach");
      const examples = Examples.parse(JSON.parse(readFileSync(flag("examples") ?? "", "utf8")));
      const root = process.cwd();

      const replay = flag("replay");
      if (!replay && !rest.includes("--live-go-ahead")) {
        const tiers = chainFromEnv(
          process.env as unknown as Parameters<typeof chainFromEnv>[0],
          undefined,
          { merge: rest.includes("--merge") },
        );
        console.log(
          "dry run, nothing sent. Would write " +
            namesFor(number, title).id +
            " with " +
            approaches.map((a) => a.id).join(", ") +
            " through " +
            (tiers.map((t) => t.name).join(" > ") || "no configured tier") +
            ". Add --live-go-ahead only after the owner has said go, or --replay <file> to use a recording.",
        );
        process.exit(3);
      }
      const merge = rest.includes("--merge");

      // Telemetry (plan section 9) only for a live v2 run with a database
      // configured. A v1 run and a replay leave every table alone.
      const supabaseUrl = process.env.SUPABASE_URL ?? "";
      const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
      const telemetry =
        !replay && process.env.ROUTER === "v2" && supabaseUrl !== "" && supabaseKey !== ""
          ? supabaseTelemetry(supabaseRest(supabaseUrl, supabaseKey))
          : undefined;
      let runId = "";
      let callsUsed = 0;
      if (telemetry) {
        runId = await telemetry.startRun({
          number,
          mode: merge ? "add-approach" : "new",
          callBudget: RUN_CALL_BUDGET,
        });
      }
      const recording = telemetry
        ? {
            onCall: (record: CallRecord) => {
              callsUsed += 1;
              if (runId !== "") void telemetry.recordCall(runId, record);
            },
          }
        : undefined;

      const client = replay
        ? replayClient(JSON.parse(readFileSync(replay, "utf8")))
        : selectClient(process.env as unknown as Parameters<typeof selectClient>[0], {
            ...(recording ? { routerOptions: recording } : {}),
          });
      const result = await runPipeline({
        root,
        client,
        runGates: isolatedGates(root),
        problem: { number, title },
        mode: merge ? "merge" : "new",
        approaches,
        examples,
        fields: proposal.fields,
        modelFolder: exampleFolder(root),
        pattern: flag("pattern"),
        captureDir: path.join(root, ".generate-debug"),
        today: new Date().toISOString().slice(0, 10),
        changed: () => changedPaths(root),
        ...(telemetry && runId !== ""
          ? {
              onGates: (event: GatesEvent) => {
                for (const gate of event.gates)
                  void telemetry.recordGate(runId, {
                    attempt: event.attempt,
                    checkId: gate.gate,
                    ok: gate.ok,
                    skipped: gate.skipped ?? false,
                    signature: event.signature,
                    message: gate.message,
                  });
              },
            }
          : {}),
      });
      if (telemetry && runId !== "")
        await telemetry.finishRun(
          runId,
          result.status === "passed" ? "verified" : "failed",
          callsUsed,
        );
      void MODEL_FOLDER;
      console.log(JSON.stringify(result, null, 2));
      process.exit(result.status === "passed" ? 0 : 1);
    } else {
      const names = namesFor(number, title);
      const result = checkScope(changedPaths(process.cwd()), names.folder, names.id);
      console.log(
        result.ok
          ? "in scope"
          : "REJECTED, outside " + names.folder + ": " + result.outside.join(", "),
      );
      process.exit(result.ok ? 0 : 1);
    }
  } catch (error) {
    console.error(String((error as Error).message ?? error));
    process.exit(1);
  }
}

void main();
