/**
 * land.ts - the last step on the spec path: a verified draft becomes a problem in
 * the repo.
 *
 * Git landing is the storage (plan Q8): `facts.json` and `spec.json` in
 * `src/problems/<number>-<slug>`, an entry in the generated index, and the goldens
 * in `src/demos/__golden__` beside the legacy ones. The goldens are recorded here
 * and not by the draft loop, because this step runs only after the controller
 * verified the draft and the owner said go. A golden taken from the model's own
 * output catches later drift; it never proves the draft (plan, risk 7).
 *
 * A failure at any point leaves the repo as it was: the problem folder and any
 * goldens recorded for it are removed, and the index is written only after the
 * checks pass again with the goldens in place.
 */
import { existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { specFromDraft, type DraftBundle } from "../../src/lib/spec/schema";
import type { ProblemFacts } from "../leetcode/facts";
import { writeContentJson, type LeetCodeText } from "./leetcode";
import {
  executeSpec,
  problemDir,
  removeProblemDir,
  writeProblemDir,
  type SpecReport,
} from "./execute";
import { refreshReadme } from "./housekeeping";
import { addToPattern } from "./register";

/** The generated index the site reads: one entry per problem written as data. */
export const INDEX_FILE = "src/problems/index.generated.ts";

export interface LandInput {
  root: string;
  number: number;
  slug: string;
  bundle: DraftBundle;
  facts: ProblemFacts;
  /** The pattern the problem teaches. Without it the problem lands but no pattern lists it. */
  pattern?: string;
  /** yyyy-mm-dd, the day this spec was verified. */
  today: string;
  /**
   * LeetCode's own words for the problem. The seed step reads them from here to
   * fill the row the pages load, so a landed problem needs no legacy folder.
   */
  text?: LeetCodeText | null;
  /**
   * The checks the owner has accepted as skipped, by id. A skipped check is not a pass:
   * it refuses the landing unless it is named here, and the landing records what was
   * skipped either way.
   */
  acceptSkips?: readonly string[];
  /**
   * The plan's `generated` block (Q8): the run id and one record per model call. Its
   * presence is what makes the problem a generated folder, so the gates that only apply
   * to those run on it. The landing adds the check counts itself, from the pass that
   * verified the problem.
   */
  generated?: Record<string, unknown>;
  /** Replaceable so a test need not start a child process. */
  check?: (dir: string, options: { record: boolean }) => SpecReport;
  /**
   * The report the draft loop finished on. The landing runs the same gate list and
   * will not rely on a check the loop skipped: that check would be the only thing
   * between a draft and the repo, and nobody would have repaired against it.
   */
  covered: SpecReport;
}

/** The checks a landing runs that the loop cannot: a golden exists only after this step. */
const LANDING_ONLY = new Set(["B11"]);

/**
 * The landing's invariant: the loop ran every check the landing ran. A gate the loop
 * skipped is a check nobody repaired against, so this throws and names the gate
 * instead of refusing the draft as if the model had failed it.
 */
export function assertLoopCovered(loop: SpecReport, landing: SpecReport): void {
  const ran = new Set(loop.gates.filter((gate) => !gate.skipped).map((gate) => gate.id));
  const missed = landing.gates
    .filter((gate) => !LANDING_ONLY.has(gate.id) && !ran.has(gate.id))
    .map((gate) => gate.id);
  if (missed.length > 0)
    throw new Error(
      "the draft loop skipped " +
        missed.join(", ") +
        ", which the landing runs: a check the loop did not run is one the draft was never repaired against",
    );
}

export interface LandResult {
  dir: string;
  indexPath: string;
  goldens: string[];
  registered: boolean;
  /** The checks the owner accepted as skipped, by id. Empty when nothing was skipped. */
  skipped: string[];
}

/** Every check by outcome. A skipped check is neither a pass nor a failure. */
export interface CheckOutcome {
  id: string;
  outcome: "pass" | "fail" | "skipped";
  message: string;
}

export function checkOutcomes(report: SpecReport): CheckOutcome[] {
  return report.gates.map((gate) => ({
    id: gate.id,
    outcome: gate.skipped ? "skipped" : gate.ok ? "pass" : "fail",
    message: gate.message,
  }));
}

/** The skipped checks in report order, each with the reason it gave. */
export function skippedIn(report: SpecReport): { id: string; message: string }[] {
  return report.gates
    .filter((gate) => gate.skipped)
    .map((gate) => ({ id: gate.id, message: gate.message }));
}

/** The golden files this problem owns, named the way `golden.test.ts` reads them. */
export function goldenNames(id: string, bundle: DraftBundle): string[] {
  return bundle.approaches.map((approach) => id + "." + approach.id + ".trace.json");
}

function firstFailure(report: SpecReport): string {
  const gate = report.gates.find((entry) => !entry.ok);
  return gate ? gate.id + " " + gate.gate + ": " + gate.message : "no gate failed";
}

function numberOf(folder: string): number {
  return Number(folder.split("-")[0]);
}

/** The verified date each listed problem already had, keyed by number. */
function datesIn(text: string): Map<number, string> {
  const dates = new Map<number, string>();
  for (const match of text.matchAll(
    /ProblemSpecSchema\.parse\(spec([0-9]+)\)[\s\S]{0,200}?verified: "([^"]+)"/g,
  ))
    dates.set(Number(match[1]), match[2] ?? "");
  return dates;
}

const HEAD = [
  "/**",
  " * Generated. Rewritten by the land step, sorted by number, never hand-edited.",
  " *",
  " * Each entry is a problem written as data (facts.json, spec.json) and adapted to",
  " * the DemoSpec the site already reads. The legacy folders in src/demos are not",
  " * listed here.",
  " */",
  'import type { DemoSpec } from "../lib/demo";',
  'import { FactsSchema, ProblemSpecSchema } from "../lib/spec/schema";',
  'import { specToDemo } from "../lib/spec/specToDemo";',
].join("\n");

/**
 * The index as text. A problem that is already listed keeps the date it had, so
 * landing a second problem never re-dates the first.
 */
export function renderIndex(root: string, options: { today: string }): string {
  const problems = path.join(root, "src", "problems");
  const folders = existsSync(problems)
    ? readdirSync(problems)
        .filter((name) => statSync(path.join(problems, name)).isDirectory())
        .filter((name) => /^[0-9]+-[a-z0-9-]+$/.test(name))
        .filter(
          (name) =>
            existsSync(path.join(problems, name, "spec.json")) &&
            existsSync(path.join(problems, name, "facts.json")),
        )
        .sort((a, b) => numberOf(a) - numberOf(b) || a.localeCompare(b))
    : [];
  const indexPath = path.join(root, INDEX_FILE);
  const dates = datesIn(existsSync(indexPath) ? readFileSync(indexPath, "utf8") : "");
  const lines = [HEAD];
  for (const folder of folders)
    lines.push("import facts" + String(numberOf(folder)) + ' from "./' + folder + '/facts.json";');
  for (const folder of folders)
    lines.push("import spec" + String(numberOf(folder)) + ' from "./' + folder + '/spec.json";');
  lines.push("", "export const specProblems: DemoSpec[] = [");
  for (const folder of folders) {
    const n = String(numberOf(folder));
    lines.push(
      "  specToDemo(ProblemSpecSchema.parse(spec" + n + "), FactsSchema.parse(facts" + n + "), {",
      '    verified: "' + (dates.get(numberOf(folder)) ?? options.today) + '",',
      "  }),",
    );
  }
  lines.push("];", "");
  return lines.join("\n");
}

export function writeIndex(root: string, options: { today: string }): string {
  writeFileSync(path.join(root, INDEX_FILE), renderIndex(root, options));
  return INDEX_FILE;
}

function patternExists(root: string, pattern: string): boolean {
  const file = path.join(root, "src", "demos", "patterns.ts");
  return existsSync(file) && readFileSync(file, "utf8").includes('name: "' + pattern + '"');
}

/**
 * Writes the problem, records its goldens, checks it again against them, then lists
 * it. Nothing is written unless the checks pass with the goldens in place.
 */
export function landProblem(input: LandInput): LandResult {
  const dir = problemDir(input.number, input.slug);
  const full = path.join(input.root, dir);
  const id = input.slug + "-" + String(input.number);
  const goldens = goldenNames(id, input.bundle);
  const goldenDir = path.join(input.root, "src", "demos", "__golden__");
  let skipped: string[] = [];

  // Everything that can refuse the landing is refused before the first write.
  if (existsSync(full)) throw new Error(dir + " is already there: landing writes a new problem");
  if (input.pattern && !patternExists(input.root, input.pattern))
    throw new Error('no pattern named "' + input.pattern + '" in src/demos/patterns.ts');

  const check =
    input.check ??
    ((where: string, options: { record: boolean }) => executeSpec(input.root, where, options));
  const undo = (): void => {
    removeProblemDir(input.root, dir);
    for (const file of goldens) rmSync(path.join(goldenDir, file), { force: true });
  };

  writeProblemDir(
    input.root,
    dir,
    {
      schema: 1,
      number: input.number,
      ...specFromDraft(input.bundle),
      ...(input.generated ? { generated: input.generated } : {}),
    },
    input.facts,
  );
  if (input.text) writeContentJson(full, input.text);
  try {
    const recorded = check(dir, { record: true });
    if (!recorded.ok)
      throw new Error("the goldens could not be recorded: " + firstFailure(recorded));
    const verified = check(dir, { record: false });
    if (!verified.ok)
      throw new Error(
        "the problem failed its checks with the goldens in place: " + firstFailure(verified),
      );
    // The loop must have run everything the landing just ran. A gate it skipped is a
    // check nobody repaired against, so this throws rather than refusing the draft.
    assertLoopCovered(input.covered, verified);
    const seen = new Map<string, string>();
    for (const skip of [...skippedIn(recorded), ...skippedIn(verified)])
      if (!seen.has(skip.id)) seen.set(skip.id, skip.message);
    const accepted = input.acceptSkips ?? [];
    const unaccepted = [...seen.keys()].filter((id) => !accepted.includes(id));
    if (unaccepted.length > 0)
      throw new Error(
        "a skipped check does not land unless the owner accepts it by name: " +
          unaccepted.map((id) => id + " (" + (seen.get(id) ?? "") + ")").join("; ") +
          ". Run again with --accept-skips " +
          unaccepted.join(",") +
          " once the owner has said so.",
      );
    skipped = [...seen.keys()];
    if (input.generated) {
      // The counts come from the pass that verified the problem, not from the run
      // before it: a draft-stage skip that the landing ran for real must not be
      // recorded as a skip. The gates read the block's presence, never its counts,
      // so rewriting it here cannot change what they found.
      writeProblemDir(
        input.root,
        dir,
        {
          schema: 1,
          number: input.number,
          ...specFromDraft(input.bundle),
          generated: {
            ...input.generated,
            checks: {
              passed: verified.gates.filter((entry) => entry.ok && !entry.skipped).length,
              skipped: verified.gates.filter((entry) => entry.skipped).length,
            },
          },
        },
        input.facts,
      );
    }
  } catch (error) {
    undo();
    throw error;
  }

  const indexPath = writeIndex(input.root, { today: input.today });
  const registered = Boolean(input.pattern);
  if (input.pattern) {
    addToPattern(input.root, { id, pattern: input.pattern });
    refreshReadme(input.root);
  }
  return { dir, indexPath, goldens, registered, skipped };
}
