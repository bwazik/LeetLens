/**
 * plan-worker.ts - the worker that builds plans.
 *
 * It owns the registry, so a request is an id and a few field values, never a
 * source string to execute: the page cannot hand this worker code to run, only
 * which problem and approach to measure. Building a plan runs a solution, and a
 * solution can loop; in here that costs a stopped worker, not a frozen tab.
 */
import { PROBLEMS } from "../demos";
import { PlanRequestSchema } from "../lib/schema";

type Request = {
  id: number;
  problemId: string;
  approachId: string;
  values: Record<string, string>;
};

const reply = (message: unknown): void => {
  (self as unknown as { postMessage(value: unknown): void }).postMessage(message);
};

self.onmessage = (event: MessageEvent<unknown>) => {
  // The page is the only sender, but a boundary is a boundary: the request is
  // checked before it is used, and a bad one answers with a sentence.
  const parsed = PlanRequestSchema.safeParse(event.data);
  if (!parsed.success) {
    reply({ error: "the plan request was not a request: " + parsed.error.issues[0].message });
    return;
  }
  const { id, problemId, approachId, values } = parsed.data as Request;
  try {
    const problem = PROBLEMS.find((candidate) => candidate.id === problemId);
    if (!problem) throw new Error('no problem "' + problemId + '" in the registry');
    const approach = problem.approaches.find((candidate) => candidate.id === approachId);
    if (!approach)
      throw new Error('problem "' + problemId + '" has no approach "' + approachId + '"');
    reply({ id, plan: approach.build(values) });
  } catch (error) {
    reply({ id, error: error instanceof Error ? error.message : String(error) });
  }
};
