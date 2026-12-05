/**
 * The pipeline: write the folder, run the gates in isolation, retry a bounded
 * number of times with what failed, and enter the registry only on a pass.
 *
 * The model client and the gate runner are passed in, so every test runs on
 * recorded replies and a stub or the real isolated gates, never a live model.
 */
import { MODE_TOKENS, writeMode } from "../llm/modes";
import { viewsFile } from "./slots";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { LlmClient } from "../llm/types";
import { Examples, writeExamples, type ExampleList } from "./examples";
import {
  checkFiles,
  clearModelFiles,
  formatFileBlocks,
  parseFileBlocks,
  writeFiles,
} from "./files";
import { gateLine, type GateRunner } from "./isolated";
import type { GateResult } from "../gates-core";
import { formatFiles } from "./housekeeping";
import type { ApproachProposal } from "./proposal";
import type { ProblemRef } from "./propose";
import { fetchLeetCodeText, writeContentJson } from "./leetcode";
import { registerProblem } from "./register";
import { namesFor, scaffoldProblem, writeProvenance } from "./scaffold";
import { checkScope } from "./scope";
import {
  exportNameFor,
  folderFields,
  folderParsers,
  registerApproach,
  seedApproachFile,
  type FolderField,
} from "./seed";
import { WRITE_SYSTEM, buildWritePrompt } from "./write";

export interface PipelineInput {
  root: string;
  client: LlmClient;
  runGates: GateRunner;
  problem: ProblemRef;
  approaches: ApproachProposal[];
  examples: ExampleList;
  /** Names of the typed input fields, from the proposal. */
  fields: string[];
  /**
   * "new" writes a problem folder from nothing. "merge" adds approaches to a
   * folder that already exists: its own files are read in as the shape to keep,
   * the model rewrites only the new approach file and index.ts, and the gates
   * judge the whole folder again, old approaches included.
   */
  mode?: "new" | "merge";
  /** Told where the run is, for a screen that shows progress. */
  onProgress?: (event: { stage: "asking" | "gates"; attempt: number; of: number }) => void;
  /** The folder whose files are shown to the model as the shape to copy. */
  modelFolder: string;
  /** The pattern to register under once the gates pass. Without one the run stops short of the registry. */
  pattern?: string;
  today: string;
  maxRetries?: number;
  /**
   * Where to keep each raw reply, so a failure leaves its evidence. Local only: the
   * folder is git-ignored. Each file names the provider, model, finish reason and size.
   */
  captureDir?: string;
  /** Paths git sees as changed; a test can stand in for it. */
  changed: () => string[];
  /**
   * One call after every gates run, for telemetry. Undefined means no telemetry:
   * a v1 run is exactly as before.
   */
  onGates?: (event: GatesEvent) => void;
}

/** One gates run as telemetry wants it: one gate_runs row per gate under the run's id. */
export interface GatesEvent {
  attempt: number;
  /** A hash of the sorted check ids, so one try's row set can be matched across runs. */
  signature: string;
  gates: GateResult[];
  /** Wall time of the whole gates run. Per-gate timing is not measured, so rows leave ms empty. */
  ms: number;
}

/** The gate_runs signature: sha256 of the sorted check ids, shortened. */
export function gateSignature(gates: GateResult[]): string {
  return createHash("sha256")
    .update(
      gates
        .map((gate) => gate.gate)
        .sort()
        .join("\n"),
    )
    .digest("hex")
    .slice(0, 16);
}

export type PipelineResult =
  | {
      status: "passed";
      id: string;
      folder: string;
      attempts: number;
      registered: boolean;
      gates: string;
      /** Files the model wrote, by name. */
      files: string[];
    }
  | { status: "failed"; id: string; attempts: number; reason: string; gates: string };

function captureReply(
  dir: string,
  id: string,
  label: string,
  maxTokens: number,
  reply: {
    text: string;
    provider: string;
    model: string;
    finishReason?: string;
    usage?: { input: number; output: number };
  },
): void {
  try {
    mkdirSync(dir, { recursive: true });
    const head = [
      "provider: " + reply.provider,
      "model: " + reply.model,
      "finish_reason: " + (reply.finishReason ?? "unreported"),
      "max_tokens_sent: " + String(maxTokens),
      "chars: " + String(reply.text.length),
      reply.usage
        ? "tokens: " + String(reply.usage.input) + " in, " + String(reply.usage.output) + " out"
        : "tokens: unreported",
      "----",
    ];
    writeFileSync(path.join(dir, id + "-" + label + ".txt"), head.join("\n") + "\n" + reply.text);
  } catch {
    // evidence is best effort; it must never fail a run
  }
}

function rawNote(input: PipelineInput): string {
  return input.captureDir
    ? " (the raw replies are saved in " + path.relative(input.root, input.captureDir) + "/)"
    : "";
}

/**
 * What the next try is told: every gate that failed, in full, so the retry fixes the
 * exact thing instead of starting over. The gate messages already name the approach
 * and the line, and they are capped where they are built, so this only joins them.
 */
function summarise(gates: Array<{ gate: string; ok: boolean; message: string }>): string {
  return gates
    .filter((gate) => !gate.ok)
    .map((gate) => gate.gate + ": " + gate.message.slice(0, 2000))
    .join(" | ");
}

export async function runPipeline(input: PipelineInput): Promise<PipelineResult> {
  const parsedExamples = Examples.parse(input.examples);
  const names = namesFor(input.problem.number, input.problem.title);
  const approachIds = input.approaches.map((approach) => approach.id);
  const before = new Set(input.changed());
  const goldenPrefix = names.id + ".";
  const goldenDir = path.join(input.root, "src", "demos", "__golden__");

  const merge = input.mode === "merge";
  const existingDir = path.join(input.root, "src", "demos", names.folder);
  if (merge && !existsSync(existingDir)) {
    throw new Error("there is no src/demos/" + names.folder + " to add an approach to");
  }
  const scaffold = merge
    ? { ...names, dir: existingDir }
    : scaffoldProblem(input.root, {
        number: input.problem.number,
        title: input.problem.title,
        approaches: approachIds,
        verified: input.today,
      });
  if (!merge) writeExamples(scaffold.dir, parsedExamples);

  /** The approach ids the folder already has, read from its provenance record. */
  const already: string[] = merge
    ? [
        ...readFileSync(path.join(existingDir, "provenance.ts"), "utf8").matchAll(
          /id:\s*"([^"]+)"/g,
        ),
      ]
        .map((match) => match[1])
        .filter((id) => id !== names.id)
    : [];
  /**
   * What the person supplied may already be on the problem. Compare it against the
   * folder's own approaches before anything is written: the same approach saved
   * twice is worse than a run that stops and says so.
   */
  if (merge && already.length > 0) {
    const words = (text: string) =>
      new Set(
        text
          .toLowerCase()
          .split(/[^a-z]+/)
          .filter((word) => word.length > 3),
      );
    const overlap = (a: Set<string>, b: Set<string>) => {
      const shared = [...a].filter((word) => b.has(word)).length;
      const union = new Set([...a, ...b]).size;
      return union === 0 ? 0 : shared / union;
    };
    for (const approach of input.approaches) {
      const mine = words(approach.label + " " + approach.summary);
      for (const id of already) {
        const file = path.join(existingDir, id + ".ts");
        if (!existsSync(file)) continue;
        const source = readFileSync(file, "utf8");
        const label = /label:\s*"([^"]*)"/.exec(source)?.[1] ?? "";
        const summary = /summary:\s*"([^"]*)"/.exec(source)?.[1] ?? "";
        const ratio = id === approach.id ? 1 : overlap(mine, words(label + " " + summary));
        if (ratio < 0.5) continue;
        throw new Error(
          "this approach already exists on " +
            input.problem.title +
            ": " +
            id +
            (label ? ' ("' + label + '")' : "") +
            ". What you supplied says the same thing" +
            (ratio < 1 ? " in " + String(Math.round(ratio * 100)) + "% of the same words" : "") +
            ", so there is nothing new to save. Describe a different technique if you want another approach.",
        );
      }
    }
  }
  const allApproachIds = merge
    ? [...already, ...approachIds.filter((id) => !already.includes(id))]
    : approachIds;

  /** The folder's own files, so a merge keeps them and only rewrites what it must. */
  const seed: Record<string, string> = {};
  if (merge) {
    for (const name of readdirSync(existingDir)) {
      if (name.endsWith(".ts") && name !== "provenance.ts" && name !== "examples.ts") {
        seed[name] = readFileSync(path.join(existingDir, name), "utf8");
      }
    }
  }

  /**
   * In a merge the folder's own typed fields are the truth, not the proposal's: the
   * folder already parses its own names, and a proposal written from the statement
   * calls the same field something else. Holding both is how one field got parsed
   * twice under two names, so every value arrived empty.
   */
  const fields: FolderField[] = merge
    ? folderFieldsIn(existingDir, input.fields)
    : input.fields.map((name) => ({ name }));
  const fieldNames = fields.map((field) => field.name);

  /**
   * The starting file for each new approach, written from the proposal and the folder.
   * The model fills in the walk; the parts the proposal already decided are not asked
   * for again, because that is exactly where every merge run lost a try.
   */
  const starts: Record<string, string> = {};
  if (merge) {
    const parsers = parsersIn(existingDir);
    const entry = names.folder.replace(/\d+$/, "");
    for (const approach of input.approaches) {
      starts[approach.id + ".ts"] = seedApproachFile({
        problem: input.problem,
        id: names.id,
        entry,
        approach,
        fields,
        parsers,
      });
    }
  }

  const cleanUp = (): void => {
    if (merge) return; // an existing folder and its traces are never thrown away by a failed try
    rmSync(scaffold.dir, { recursive: true, force: true });
    if (existsSync(goldenDir)) {
      for (const file of readdirSync(goldenDir)) {
        if (file.startsWith(goldenPrefix)) rmSync(path.join(goldenDir, file), { force: true });
      }
    }
  };

  const tries = 1 + Math.min(input.maxRetries ?? 2, 3);
  let feedback: string | undefined;
  let lastSignature = "";
  let lastGates = "";
  let written: string[] = [];
  const current: Record<string, string> = {};
  // In a merge the pipeline registers the approach in index.ts itself, so the only
  // file the model writes is the approach's own.
  // One approach with declared views: views.ts is a template over the declaration.
  const declared = !merge && input.approaches.length === 1 ? input.approaches[0] : undefined;
  const fixedViews =
    declared?.vars && declared.views ? viewsFile(declared.vars, declared.views) : undefined;
  const targets = merge
    ? approachIds.map((id) => id + ".ts")
    : [
        "input.ts",
        "reference.ts",
        ...(fixedViews ? [] : ["views.ts"]),
        ...approachIds.map((id) => id + ".ts"),
        "index.ts",
      ];
  for (let attempt = 1; attempt <= tries; attempt += 1) {
    input.onProgress?.({ stage: "asking", attempt, of: tries });
    // One call per file: a reply can no longer be cut off by the length cap, a failure is
    // local to one file, and a retry asks again only for the files the complaint names.
    const redo =
      attempt === 1 || feedback === undefined
        ? targets
        : (() => {
            // A gate names the approach, not the file: match both spellings.
            const named = targets.filter(
              (name) =>
                feedback?.includes(name) || feedback?.includes(name.replace(/\.ts$/, "") + ":"),
            );
            // A file an earlier try never produced is not in `current`; the complaint
            // cannot name it, so ask for it again along with the ones it does name.
            const missing = targets.filter(
              (name) => !(name in current) && !(merge && name in seed),
            );
            return named.length > 0 ? [...new Set([...named, ...missing])] : targets;
          })();
    // In a merge the folder's files are the shape the model copies, and index.ts is
    // registered by the pipeline below, never by the model.
    const files: Record<string, string> = merge ? { ...seed } : {};
    for (const [name, code] of Object.entries(current)) {
      if (!redo.includes(name)) files[name] = code;
    }
    if (fixedViews) files["views.ts"] = fixedViews;
    let promptHash = "";
    let lastReply: { model: string; provider: string } | undefined;
    let problemsFound: string[] = [];
    for (const target of targets) {
      if (!redo.includes(target) || target in files) continue;
      const prompt = buildWritePrompt({
        problem: input.problem,
        id: names.id,
        approaches: input.approaches,
        examples: parsedExamples,
        fields: fieldNames,
        modelFolder: merge ? formatFileBlocks(seed) : input.modelFolder,
        feedback,
        only: target,
        ...(starts[target] !== undefined ? { start: starts[target] } : {}),
        have: files,
        ...(current[target] !== undefined ? { previous: current[target] } : {}),
      });
      promptHash = createHash("sha256")
        .update(promptHash + prompt)
        .digest("hex");
      input.onProgress?.({ stage: "asking", attempt, of: tries });
      const maxTokens = MODE_TOKENS[writeMode(current[target] !== undefined)];
      let reply: Awaited<ReturnType<LlmClient["generate"]>>;
      try {
        reply = await input.client.generate({
          system: WRITE_SYSTEM,
          prompt,
          maxTokens,
          // What the call is for, so a v2 run's gen_calls row can say. The v1 chain ignores it.
          meta: { stage: writeMode(current[target] !== undefined), attempt, promptHash },
        });
      } catch (error) {
        // No model answered: leave nothing behind, then let the caller see why.
        cleanUp();
        throw error;
      }
      lastReply = { model: reply.model, provider: reply.provider };
      if (input.captureDir) {
        const first = Object.keys(files).length === 0 || target === redo[0];
        captureReply(
          input.captureDir,
          names.id,
          "try" + String(attempt) + (first ? "" : "-" + target),
          maxTokens,
          reply,
        );
      }
      const parsed = parseFileBlocks(reply.text);
      if (parsed.problems.length > 0) {
        problemsFound = [
          reply.finishReason === "length"
            ? "the reply for " +
              target +
              " hit the length limit and was cut off; keep the file shorter and complete"
            : parsed.problems.slice(0, 3).join("; "),
        ];
        break;
      }
      Object.assign(files, parsed.files);
      if (!(target in files)) {
        problemsFound = ["the reply has no block for " + target + ", which this call must write"];
        break;
      }
    }
    if (problemsFound.length > 0) {
      feedback = problemsFound.join("; ");
      Object.assign(current, files);
      continue;
    }
    if (merge) {
      let registered = files["index.ts"] ?? seed["index.ts"] ?? "";
      for (const id of approachIds) {
        const taken = (name: string): boolean => new RegExp("\\b" + name + "\\b").test(registered);
        let exportName = exportNameFor(id);
        while (taken(exportName)) exportName += "2";
        registered = registerApproach(registered, { id, exportName });
      }
      files["index.ts"] = registered;
    }
    // A merge only needs the new approach files: the folder's own files (and the
    // existing approach's source, which need not be named after its id) are already
    // there and the gates judge them as they are.
    const refused = checkFiles(files, merge ? approachIds : allApproachIds);
    if (refused.length > 0) {
      feedback = refused.slice(0, 4).join("; ");
      continue;
    }
    Object.assign(current, files);
    void lastReply;

    clearModelFiles(scaffold.dir, written);
    writeFiles(scaffold.dir, files);
    written = Object.keys(files);
    // The repo's own Prettier runs on what the model wrote, so the format check
    // stays green without anyone hand-editing the folder.
    formatFiles(
      input.root,
      written.map((name) => path.join("src", "demos", names.folder, name)),
    );

    // Scope, in code: anything new outside this problem's own paths ends the run.
    const outside = checkScope(
      input.changed().filter((file) => !before.has(file)),
      names.folder,
      names.id,
    );
    if (!outside.ok) {
      cleanUp();
      return {
        status: "failed",
        id: names.id,
        attempts: attempt,
        reason: "changes outside the problem's folder: " + outside.outside.slice(0, 5).join(", "),
        gates: lastGates,
      };
    }

    input.onProgress?.({ stage: "gates", attempt, of: tries });
    const gatesStarted = Date.now();
    const report = input.runGates(names.folder, {
      id: names.id,
      approaches: allApproachIds,
      fields: fieldNames,
      state: Object.fromEntries(input.approaches.map((approach) => [approach.id, approach.state])),
      ...(merge && already.length > 0 ? { exempt: already } : {}),
    });
    input.onGates?.({
      attempt,
      signature: gateSignature(report.gates),
      gates: report.gates,
      ms: Date.now() - gatesStarted,
    });
    lastGates = gateLine(report.gates);
    if (report.ok) {
      writeProvenance(scaffold.dir, names, {
        number: input.problem.number,
        title: input.problem.title,
        // A merge adds to the record; it never drops the approaches the folder already had.
        approaches: merge ? allApproachIds : approachIds,
        verified: input.today,
        generated: {
          model: lastReply?.model ?? "unknown",
          provider: lastReply?.provider ?? "unknown",
          promptHash,
          attempts: attempt,
          gates: lastGates,
        },
      });
      // The problem's own words, so the row this run's job writes is complete.
      // Best effort on purpose: a fetch that fails leaves those fields empty and
      // the run still passed its gates.
      if (!merge) {
        try {
          const text = await fetchLeetCodeText(names.slug);
          if (text) writeContentJson(scaffold.dir, text);
          else console.warn("leetcode: no text for " + names.slug + ", the row keeps empty fields");
        } catch (error) {
          console.warn("leetcode: text fetch failed (" + String((error as Error).message) + ")");
        }
      }
      let registered = false;
      if (input.pattern && !merge) {
        registerProblem(input.root, { folder: names.folder, id: names.id, pattern: input.pattern });
        registered = true;
      }
      return {
        status: "passed",
        id: names.id,
        folder: names.folder,
        attempts: attempt,
        registered,
        gates: lastGates,
        files: written.slice().sort(),
      };
    }
    feedback = summarise(report.gates);
    // The same failing gate with the same complaint twice running: the model changed
    // its files and nothing moved, so the cause is probably not in them.
    const signature = report.gates
      .filter((gate) => !gate.ok)
      .map((gate) => gate.gate + ": " + gate.message)
      .join("\n");
    if (signature !== "" && signature === lastSignature) {
      cleanUp();
      return {
        status: "failed",
        id: names.id,
        attempts: attempt,
        reason:
          "stopped after try " +
          String(attempt) +
          ": the same gate failed with the same complaint as the try before, so this is probably the pipeline or its checks, not something the model can fix. " +
          feedback +
          rawNote(input),
        gates: lastGates,
      };
    }
    lastSignature = signature;
  }

  cleanUp();
  return {
    status: "failed",
    id: names.id,
    attempts: tries,
    reason: (feedback ?? "no valid reply") + rawNote(input),
    gates: lastGates,
  };
}

/** The folder's own typed fields, or the proposal's names when it declares none. */
function folderFieldsIn(dir: string, fallback: string[]): FolderField[] {
  try {
    const found = folderFields(readFileSync(path.join(dir, "index.ts"), "utf8"));
    if (found.length > 0) return found;
  } catch {
    // no readable index.ts: the proposal's names are all there is to go on
  }
  return fallback.map((name) => ({ name }));
}

/** The `parse*` functions the folder's input.ts exports. */
function parsersIn(dir: string): string[] {
  try {
    return folderParsers(readFileSync(path.join(dir, "input.ts"), "utf8"));
  } catch {
    return [];
  }
}
