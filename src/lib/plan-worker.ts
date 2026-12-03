/**
 * The worker that builds plans for a typed case.
 *
 * A visitor's own input runs the problem's reference solution here, off the page's
 * thread, so a slow or runaway run can be cut off without freezing the page. The
 * source that runs is the repo's own; the visitor supplies only the input values.
 */
import { getDemo } from "./demos";
import type { Plan } from "./plan";

export interface PlanJob {
  slug: string;
  values: Record<string, string>;
}

export interface BuiltApproach {
  id: string;
  label: string;
  summary: string;
  plan: Plan;
}

export type PlanReply =
  | { ok: true; approaches: BuiltApproach[]; defaultId: string; noAnswer: boolean }
  | { ok: false; error: string };

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<PlanJob>) => void) | null;
  postMessage: (reply: PlanReply) => void;
};

scope.onmessage = (event) => {
  const demo = getDemo(event.data.slug);
  if (!demo) {
    scope.postMessage({ ok: false, error: "This problem has no reference solution to run." });
    return;
  }
  const approaches: BuiltApproach[] = [];
  let firstError = "";
  for (const approach of demo.approaches) {
    try {
      const plan = approach.build(event.data.values);
      approaches.push({ id: approach.id, label: approach.label, summary: approach.summary, plan });
    } catch (error) {
      if (!firstError) firstError = error instanceof Error ? error.message : String(error);
    }
  }
  if (approaches.length === 0) {
    scope.postMessage({ ok: false, error: firstError || "That input cannot be drawn." });
    return;
  }
  scope.postMessage({
    ok: true,
    approaches,
    defaultId: demo.defaultApproach,
    noAnswer: demo.noAnswer ? demo.noAnswer(approaches[0].plan.result) : false,
  });
};
