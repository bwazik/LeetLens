/**
 * use-live-plan.ts - the live-input plumbing, and nothing else.
 *
 * Keeps the last plan that built, rebuilds a beat after typing stops, and holds
 * which approach is selected. Building a plan runs a solution, so the build is
 * asked for rather than done here: the shell hands in where plans come from,
 * which is a worker in the page and the file itself in a test.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { approachOf, initialValues, type DemoSpec } from "./demo";
import type { Plan } from "./plan";

/** Where a plan comes from: a worker in the page, a direct call in a test. */
export type PlanRequest = (
  spec: DemoSpec,
  approachId: string,
  values: Record<string, string>,
) => Promise<Plan>;

/** Build in place, on this thread. The fallback when there is no worker. */
export const buildHere: PlanRequest = (spec, approachId, values) => {
  try {
    return Promise.resolve(approachOf(spec, approachId).build(values));
  } catch (error) {
    return Promise.reject(error);
  }
};

export interface LivePlan {
  /** Last plan that built successfully; null until the first one arrives.
   *  Never replaced by a failed attempt. */
  plan: Plan | null;
  /** Bumps on every successful build and on every approach switch, so the
   *  player can restart at step one. */
  revision: number;
  values: Record<string, string>;
  /** Why the current input cannot be drawn, or null. */
  error: string | null;
  /** True while the first build is out, or while the debounced rebuild is
   *  still waiting. */
  pending: boolean;
  /** The approach the plan was built with. */
  approachId: string;
  setValue: (name: string, value: string) => void;
  reset: () => void;
  setApproach: (id: string) => void;
}

interface Built {
  plan: Plan | null;
  revision: number;
  from: Record<string, string>;
  approachId: string;
}

function sameValues(a: Record<string, string>, b: Record<string, string>): boolean {
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => a[key] === b[key]);
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Rebuild the plan a beat after typing stops.
 *
 * A failed build leaves `plan` on the last good one and only sets `error`, so
 * the screen never goes blank because of a half-typed input. An approach switch
 * is not debounced: it is one click, and the drawing should follow it at once.
 * Answers can come back out of order - a slow run typed over by a fast one - so
 * each request carries a ticket and only the newest one is allowed to land.
 */
export function useLivePlan(
  spec: DemoSpec,
  request: PlanRequest = buildHere,
  delay = 250,
): LivePlan {
  const [values, setValues] = useState<Record<string, string>>(() => initialValues(spec));
  const [approachId, setApproachId] = useState(spec.defaultApproach);
  const [built, setBuilt] = useState<Built>({
    plan: null,
    revision: 0,
    from: {},
    approachId: spec.defaultApproach,
  });
  const [error, setError] = useState<string | null>(null);
  const ticket = useRef(0);

  /** The input has moved on from the one the plan was built from. */
  const pending = !sameValues(values, built.from);

  const build = useCallback(
    (id: string, input: Record<string, string>) => {
      const mine = ticket.current + 1;
      ticket.current = mine;
      request(spec, id, input).then(
        (plan) => {
          if (mine !== ticket.current) return;
          setBuilt((prev) => ({
            plan,
            revision: prev.plan === null ? prev.revision : prev.revision + 1,
            from: input,
            approachId: id,
          }));
          setError(null);
        },
        (err: unknown) => {
          if (mine !== ticket.current) return;
          setError(messageOf(err));
          setBuilt((prev) => ({ ...prev, from: input, approachId: id }));
        },
      );
    },
    [request, spec],
  );

  useEffect(() => {
    if (!pending) return;
    // The first plan is asked for at once; after that, typing gets a beat to
    // settle so a half-typed input is not measured on every keystroke.
    if (built.plan === null) {
      build(approachId, values);
      return;
    }
    const timer = window.setTimeout(() => build(approachId, values), delay);
    return () => window.clearTimeout(timer);
  }, [pending, built.plan, approachId, values, build, delay]);

  const chooseApproach = useCallback(
    (id: string) => {
      if (id === approachId) return;
      setApproachId(id);
      build(id, values);
    },
    [approachId, build, values],
  );

  return {
    plan: built.plan,
    revision: built.revision,
    values,
    error: pending ? null : error,
    pending,
    approachId: built.approachId,
    setValue: (name, value) => setValues((prev) => ({ ...prev, [name]: value })),
    reset: () => setValues(initialValues(spec)),
    setApproach: chooseApproach,
  };
}
