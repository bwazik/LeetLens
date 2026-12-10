import { describe, expect, it } from "vitest";
import { demo as FIXTURE } from "../../scripts/seed/fixtures/twoSum167/index";
import { initialValues } from "./demo";
import { PLAN_SCHEMA, TRACE_SCHEMA, parsePlan, parseTrace } from "./schema";

const problem = FIXTURE;
const plan = problem.approaches[0].build(initialValues(problem));

/** JSON as it crosses a thread, which is where a plan is actually checked. */
const crossed = <T>(value: T): unknown => JSON.parse(JSON.stringify(value));

describe("a plan crossing a boundary", () => {
  it("passes as it is, and passes again after a JSON round trip", () => {
    expect(parsePlan(crossed(plan))).toEqual(plan);
  });

  it("is refused when the version is not the one this renderer draws", () => {
    const next = { ...(crossed(plan) as Record<string, unknown>), schema: PLAN_SCHEMA + 1 };
    expect(() => parsePlan(next)).toThrow(
      new RegExp("does not match version " + String(PLAN_SCHEMA)),
    );
  });

  it("is refused when a view is missing a field, naming where", () => {
    const broken = crossed(plan) as { views: Array<Record<string, unknown>> };
    delete broken.views[0].source;
    expect(() => parsePlan(broken)).toThrow(/at views\.0/);
  });

  it("is refused when a step has no vars", () => {
    const broken = crossed(plan) as { steps: Array<Record<string, unknown>> };
    delete broken.steps[0].vars;
    expect(() => parsePlan(broken)).toThrow(/at steps\.0/);
  });
});

describe("a stored trace", () => {
  it("passes for a real run", () => {
    const trace = {
      code: plan.code,
      meta: { title: plan.title, input: plan.input, result: plan.result },
      steps: plan.steps,
    };
    expect(parseTrace(crossed(trace)).steps).toHaveLength(plan.steps.length);
  });

  it("is refused when a tagged value is a kind nobody records", () => {
    const trace = {
      code: ["x"],
      meta: { title: "t", input: "i", result: "r" },
      steps: [
        {
          i: 0,
          line: 1,
          marker: "start",
          note: "",
          vars: { a: { t: "promise", v: 1 } },
        },
      ],
    };
    expect(() => parseTrace(trace)).toThrow(new RegExp("version " + String(TRACE_SCHEMA)));
  });
});
