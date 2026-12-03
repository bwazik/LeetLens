/**
 * plan-source.ts - where a plan comes from, and where it is measured.
 *
 * Building a plan runs a solution, which is the one thing on this page that can
 * take an unbounded amount of time. So it happens in a worker: the page keeps
 * drawing while a run measures, and a source that never finishes costs a
 * stopped worker and a sentence instead of a frozen tab. Where there is no
 * worker (a test, a very old browser) the build happens in place, because there
 * is nothing to protect and no second thread to move it to.
 */
import { buildHere, type PlanRequest } from "../lib/use-live-plan";
import { parsePlan } from "../lib/schema";
import type { Plan } from "../lib/plan";

/** How long one build may take before the worker is stopped. */
export const PLAN_TIMEOUT_MS = 4000;

interface Reply {
  id: number;
  plan?: Plan;
  error?: string;
}

interface Waiting {
  resolve: (plan: Plan) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

let worker: Worker | null = null;
let nextId = 1;
const waiting = new Map<number, Waiting>();

function stop(error: Error): void {
  if (worker) {
    worker.terminate();
    worker = null;
  }
  for (const [id, entry] of waiting) {
    clearTimeout(entry.timer);
    waiting.delete(id);
    entry.reject(error);
  }
}

function start(): Worker | null {
  // jsdom and node have no Worker: there is no second thread to move to.
  if (typeof Worker === "undefined") return null;
  if (worker) return worker;
  worker = new Worker(new URL("./plan-worker.ts", import.meta.url), {
    type: "module",
    name: "plan",
  });
  worker.onmessage = (event: MessageEvent<Reply>) => {
    const { id, plan, error } = event.data;
    const entry = waiting.get(id);
    if (!entry) return;
    waiting.delete(id);
    clearTimeout(entry.timer);
    if (!plan) {
      entry.reject(new Error(error ?? "the plan worker returned nothing"));
      return;
    }
    // The worker is another thread and its answer arrives as JSON: check it here
    // rather than let a malformed plan reach the renderer.
    try {
      entry.resolve(parsePlan(plan));
    } catch (bad) {
      entry.reject(bad instanceof Error ? bad : new Error(String(bad)));
    }
  };
  worker.onerror = () => {
    stop(new Error("the plan worker stopped before it answered"));
  };
  return worker;
}

/** Start the worker now, so the first plan does not wait for its boot. */
export function startPlanWorker(): void {
  start();
}

/** Build one plan: in the worker when there is one, in place when there is not. */
export const requestPlan: PlanRequest = (spec, approachId, values) => {
  const active = start();
  if (!active) return buildHere(spec, approachId, values).then(parsePlan);

  return new Promise<Plan>((resolve, reject) => {
    const id = nextId;
    nextId += 1;
    const late = () => {
      const error = new Error(
        "the run did not finish within " +
          String(PLAN_TIMEOUT_MS) +
          " ms, which is an infinite loop or worse",
      );
      stop(error);
      reject(error);
    };
    const timer = setTimeout(late, PLAN_TIMEOUT_MS);
    waiting.set(id, { resolve, reject, timer });
    active.postMessage({ id, problemId: spec.id, approachId, values });
  });
};
