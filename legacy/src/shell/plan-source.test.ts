// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { initialValues } from "../lib/demo";
import { PROBLEMS } from "../demos";
import { requestPlan } from "./plan-source";

/**
 * The fallback, and the shape of a failure.
 *
 * jsdom has no Worker, so these exercise the in-place path - the same promise
 * either way, which is what the hook depends on. The worker itself is exercised
 * in the browser test, where there is one.
 */
describe("requesting a plan", () => {
  it("builds in place when there is no worker to build in", async () => {
    expect(typeof Worker).toBe("undefined");
    const problem = PROBLEMS[0];
    const plan = await requestPlan(problem, problem.approaches[0].id, initialValues(problem));
    expect(plan.steps.length).toBeGreaterThan(4);
    expect(plan.code.length).toBeGreaterThan(4);
  });

  it("rejects with the parser's own sentence for an input it cannot draw", async () => {
    const problem = PROBLEMS[0];
    await expect(
      requestPlan(problem, problem.approaches[0].id, { [problem.fields[0].name]: "2[abc" }),
    ).rejects.toThrow(/never closed/);
  });
});
