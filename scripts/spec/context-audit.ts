/**
 * The context audit: which legacy approaches pass a `context`, with which keys,
 * and whether a spec could carry them. It is the conversion scoreboard.
 *
 * The rule (plan section 11): a legacy problem converts only if every `context`
 * binding is a derived tone rule, the opt-in `clamp`, or a computed watch over
 * declared names. COVERED lists, by demo id, the keys the spec path already
 * answers and how. Any other key keeps its problem legacy. Print it with
 * `npm run audit:context`.
 */
import { declaredNames, GLOBALS, identifiersOf } from "../../src/lib/spec/analyze";
import { initialValues, type ApproachSpec, type DemoSpec } from "../../src/lib/demo";

/** Keys the spec path covers, by demo id, and the mechanism that covers each. */
export const COVERED: Record<string, Record<string, string>> = {
  "daily-temperatures-739": {
    tonesOf: "tone rule zero-out",
    dayOf: "clamp: true on the day pointer",
  },
  "decode-string-394": { chars: "computed watch over s", tones: "tone rule char-class" },
};

export interface AuditRow {
  demo: string;
  approach: string;
  keys: string[];
  /** Keys with no covering mechanism. */
  uncovered: string[];
  verdict: "no context" | "converts" | "legacy";
}

/**
 * Names a watch entry reads that the function does not declare: they can only
 * come from `context`. This finds a context that `build` supplies but `setup`
 * does not (394 draws its character row that way).
 */
export function freeWatchNames(approach: ApproachSpec): string[] {
  const declared = new Set([...declaredNames(approach.run.source, approach.run.entry), ...GLOBALS]);
  const free = new Set<string>();
  for (const entry of approach.run.watch) {
    const names = typeof entry === "string" ? [entry] : identifiersOf(entry.expr).names;
    // `beat` is the marker name run.ts hands every watch expression, not a context key.
    for (const name of names) if (!declared.has(name) && name !== "beat") free.add(name);
  }
  return [...free];
}

export function auditApproach(demo: DemoSpec, approach: ApproachSpec): AuditRow {
  const context = approach.setup(initialValues(demo)).context ?? {};
  const keys = [...new Set([...Object.keys(context), ...freeWatchNames(approach)])];
  const covered = COVERED[demo.id] ?? {};
  const uncovered = keys.filter((k) => !(k in covered));
  return {
    demo: demo.id,
    approach: approach.id,
    keys,
    uncovered,
    verdict: keys.length === 0 ? "no context" : uncovered.length === 0 ? "converts" : "legacy",
  };
}

export function auditAll(demos: DemoSpec[]): AuditRow[] {
  return demos.flatMap((d) => d.approaches.map((a) => auditApproach(d, a)));
}

export function scoreboard(rows: AuditRow[]): string {
  const withContext = rows.filter((r) => r.keys.length > 0);
  const lines = withContext.map(
    (r) =>
      (r.demo + " / " + r.approach).padEnd(52) +
      r.verdict.padEnd(10) +
      r.keys.join(", ") +
      (r.uncovered.length ? "   (uncovered: " + r.uncovered.join(", ") + ")" : ""),
  );
  const count = (v: AuditRow["verdict"]) => rows.filter((r) => r.verdict === v).length;
  return [
    "approach".padEnd(52) + "verdict".padEnd(10) + "context keys",
    ...lines,
    "",
    String(rows.length) +
      " approaches: " +
      String(count("no context")) +
      " without a context, " +
      String(count("converts")) +
      " whose context the spec path covers, " +
      String(count("legacy")) +
      " that stay legacy for now",
  ].join("\n");
}

if (process.argv[1]?.endsWith("context-audit.ts")) {
  void import("../../src/demos").then(({ PROBLEMS }) => {
    console.log(scoreboard(auditAll(PROBLEMS)));
  });
}
