/**
 * Diagnosis (plan section 5.5): three independent answers per example, and the
 * pattern of agreement says what to repair, so the model is never asked to repair
 * the wrong thing.
 *
 *   solution  reference  LeetCode   diagnosis
 *   =         =          =          good
 *   =         =          !=         facts-suspect  (stop: show the owner the parsed example)
 *   !=        = LeetCode            solution-bug   (repair `code`)
 *   = LeetCode  !=                  reference-bug  (repair `reference`)
 *   !=        !=         !=         both-wrong     (re-draft on another tier)
 *
 * A run that threw has no answer, so it differs from everything.
 */
import { sameUnder } from "../../src/lib/answer-modes";
import type { CompareMode } from "../../src/lib/spec/schema";

export type Answer = { ok: true; text: string } | { ok: false; error: string };

export interface ExampleAnswers {
  /** 1-based, for messages. */
  example: number;
  /** LeetCode's expected result, from the parsed facts. */
  expected: string;
  reference: Answer;
  /** One per approach, by approach id. */
  solutions: Record<string, Answer>;
}

export type Kind = "good" | "facts-suspect" | "both-wrong" | "solution-bug" | "reference-bug";

export interface Finding {
  kind: Kind;
  example: number;
  /** The approach the finding is about; absent for facts-suspect and reference-bug. */
  approach?: string;
  detail: string;
}

export interface Diagnosis {
  /** The most serious finding's kind, in the order facts-suspect, both-wrong, solution-bug, reference-bug. */
  kind: Kind;
  findings: Finding[];
}

const ORDER: Kind[] = ["facts-suspect", "both-wrong", "solution-bug", "reference-bug", "good"];

const show = (a: Answer): string => (a.ok ? a.text.trim() : "threw: " + a.error.slice(0, 120));

export function diagnose(rows: ExampleAnswers[], mode: CompareMode): Diagnosis {
  const same = (a: Answer, b: Answer | string): boolean => {
    if (!a.ok) return false;
    const other = typeof b === "string" ? b : b.ok ? b.text : null;
    return other !== null && sameUnder(mode, a.text, other);
  };
  const findings: Finding[] = [];
  for (const row of rows) {
    const refOk = same(row.reference, row.expected);
    for (const [id, solution] of Object.entries(row.solutions)) {
      const solOk = same(solution, row.expected);
      const agree = same(solution, row.reference);
      const tag = "example " + String(row.example) + ", " + id + ": ";
      if (solOk && refOk) continue;
      if (agree && !solOk)
        findings.push({
          kind: "facts-suspect",
          example: row.example,
          approach: id,
          detail:
            tag +
            "solution and reference agree on " +
            show(solution) +
            " but LeetCode's expected result is " +
            row.expected,
        });
      else if (!solOk && refOk)
        findings.push({
          kind: "solution-bug",
          example: row.example,
          approach: id,
          detail:
            tag +
            "solution gave " +
            show(solution) +
            ", reference and LeetCode say " +
            row.expected,
        });
      else if (solOk && !refOk)
        findings.push({
          kind: "reference-bug",
          example: row.example,
          detail:
            tag +
            "reference gave " +
            show(row.reference) +
            ", solution and LeetCode say " +
            row.expected,
        });
      else
        findings.push({
          kind: "both-wrong",
          example: row.example,
          approach: id,
          detail:
            tag +
            "solution gave " +
            show(solution) +
            ", reference gave " +
            show(row.reference) +
            ", LeetCode says " +
            row.expected,
        });
    }
  }
  const kind = ORDER.find((k) => findings.some((f) => f.kind === k)) ?? "good";
  return { kind, findings };
}
