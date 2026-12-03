import { describe, expect, it, vi } from "vitest";

/**
 * Nothing measures a run until somebody asks for one.
 *
 * The registry used to build every approach's plan at import, so merely loading
 * the page ran five solutions before the first frame. A build is now something
 * a caller asks for, and this is the check: importing the problems compiles
 * nothing, and one build compiles one source.
 */
describe("the registry at import", () => {
  it("runs nothing, and one build runs one source", async () => {
    vi.resetModules();
    const run = await import("../lib/trace/run");
    const { PROBLEMS } = await import(".");
    const { initialValues } = await import("../lib/demo");

    expect(PROBLEMS.length).toBeGreaterThan(0);
    expect(run.compileCount()).toBe(0);

    const problem = PROBLEMS[0];
    const plan = problem.approaches[0].build(initialValues(problem));

    expect(plan.steps.length).toBeGreaterThan(4);
    expect(run.compileCount()).toBe(1);
  });
});
