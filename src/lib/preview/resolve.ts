/**
 * What the preview route draws.
 *
 * The preview exists so the evidence for a problem is a render of the real
 * views: the page hands the plan to the same ViewSpecRenderer the site uses,
 * and nothing draws a picture of its own. These two functions are the only
 * decisions it makes - which problem, and which step - so both can be tested
 * without a browser.
 */
import type { DemoSpec } from "../demo";

export interface PreviewQuery {
  /** A demo id, or any part of one. */
  problem?: string;
  /** A LeetCode number, matched against the end of a demo id. */
  number?: string;
  /** A 0-based step. Out-of-range values are clamped. */
  step?: string;
  /** When present, the middle step of the plan, which is the one worth looking at. */
  mid?: string;
  /** Which worked example to run. */
  example?: string;
}

/** The demo a query names, or undefined when nothing matches. */
export function findDemo(problems: DemoSpec[], query: PreviewQuery): DemoSpec | undefined {
  const number = (query.number ?? "").trim();
  if (number) {
    const hit = problems.find(
      (demo) => demo.id.endsWith("-" + number) || demo.id.includes("-" + number + "-"),
    );
    if (hit) return hit;
  }
  const key = (query.problem ?? "").trim();
  if (!key) return undefined;
  return problems.find((demo) => demo.id === key) ?? problems.find((demo) => demo.id.includes(key));
}

/** The step to draw: the middle one when asked, otherwise the one named, clamped. */
export function stepIndex(total: number, query: PreviewQuery): number {
  const last = Math.max(0, total - 1);
  if (query.mid !== undefined) return Math.max(0, Math.floor(total / 2) - 1);
  const asked = Number(query.step ?? "0");
  if (!Number.isFinite(asked)) return 0;
  return Math.min(Math.max(0, Math.trunc(asked)), last);
}
