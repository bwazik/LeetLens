/**
 * schema.ts - the two shapes that cross a boundary, as data a program can check.
 *
 * A plan is built in the worker and drawn in the page; a trace is recorded and
 * then stored as a golden file. Both cross a line where the other side is JSON,
 * so both are checked on arrival instead of trusted. Each shape carries a
 * version, and a mismatch is a sentence naming the field, not a blank screen.
 *
 * The schemas are written by hand against the types in `plan.ts` and
 * `trace/values.ts`. That duplication is deliberate: the types say what the code
 * intends, the schemas say what a stranger may hand us, and a test builds a real
 * plan and a real trace through both so the two cannot drift.
 */
import { z } from "zod/mini";
import type { Plan } from "./plan";
import type { Trace } from "./trace/values";

/** Version of the plan a renderer will draw. Bump when Plan changes shape. */
export const PLAN_SCHEMA = 1;

/** Version of a stored trace (Step plus Trace.meta). */
export const TRACE_SCHEMA = 2;

const TaggedSchema: z.ZodMiniType = z.lazy(() =>
  z.discriminatedUnion("t", [
    z.object({ t: z.literal("num"), v: z.number() }),
    z.object({ t: z.literal("str"), v: z.string() }),
    z.object({ t: z.literal("bool"), v: z.boolean() }),
    z.object({ t: z.literal("null") }),
    z.object({ t: z.literal("undef") }),
    z.object({ t: z.literal("nan") }),
    z.object({ t: z.literal("inf"), v: z.union([z.literal(1), z.literal(-1)]) }),
    z.object({ t: z.literal("arr"), id: z.string(), items: z.array(TaggedSchema) }),
    z.object({ t: z.literal("set"), id: z.string(), items: z.array(TaggedSchema) }),
    z.object({
      t: z.literal("map"),
      id: z.string(),
      entries: z.array(z.tuple([TaggedSchema, TaggedSchema])),
    }),
    z.object({
      t: z.literal("obj"),
      id: z.string(),
      entries: z.array(z.tuple([z.string(), TaggedSchema])),
    }),
  ]),
);

export const StepSchema = z.object({
  i: z.number().check(z.int(), z.nonnegative()),
  line: z.number().check(z.int(), z.positive()),
  marker: z.string().check(z.minLength(1)),
  note: z.string(),
  vars: z.record(z.string(), TaggedSchema),
});

export const TraceSchema = z.object({
  code: z.array(z.string()),
  meta: z.object({ title: z.string(), input: z.string(), result: z.string() }),
  steps: z.array(StepSchema),
});

const optional = z.optional;

const ViewSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("array"),
    id: z.string(),
    label: z.string(),
    source: z.string(),
    pointers: optional(z.array(z.object({ name: z.string(), indexSource: z.string() }))),
    tonesSource: optional(z.string()),
    identity: optional(z.enum(["slot", "value"])),
  }),
  z.object({
    kind: z.literal("tree"),
    id: z.string(),
    label: z.string(),
    hint: optional(z.string()),
    source: z.string(),
    leftSource: z.string(),
    rightSource: z.string(),
    statusSource: z.string(),
    rootSource: z.string(),
  }),
  z.object({
    kind: z.literal("graph"),
    id: z.string(),
    label: z.string(),
    hint: optional(z.string()),
    source: z.string(),
    columnSource: z.string(),
    degreeSource: optional(z.string()),
    statesSource: z.string(),
    edgesSource: z.string(),
  }),
  z.object({
    kind: z.literal("grid"),
    id: z.string(),
    label: z.string(),
    hint: optional(z.string()),
    source: z.string(),
    columnsSource: z.string(),
    statesSource: z.string(),
    pairsSource: optional(z.string()),
  }),
  z.object({
    kind: z.literal("groups"),
    id: z.string(),
    label: z.string(),
    hint: optional(z.string()),
    source: z.string(),
    rootSource: z.string(),
    statesSource: z.string(),
  }),
  z.object({
    kind: z.literal("trie"),
    id: z.string(),
    label: z.string(),
    hint: optional(z.string()),
    source: z.string(),
    parentSource: z.string(),
    endsSource: z.string(),
    statesSource: z.string(),
  }),
  z.object({
    kind: z.literal("queue"),
    id: z.string(),
    label: z.string(),
    source: z.string(),
    idsSource: optional(z.string()),
    hint: optional(z.string()),
    identity: optional(z.enum(["slot", "value"])),
  }),
  z.object({
    kind: z.literal("stack"),
    id: z.string(),
    label: z.string(),
    source: z.string(),
    hint: optional(z.string()),
  }),
  z.object({
    kind: z.literal("map"),
    id: z.string(),
    label: z.string(),
    source: z.string(),
    statesSource: optional(z.string()),
    shape: optional(z.enum(["map", "set"])),
    hint: optional(z.string()),
  }),
  z.object({
    kind: z.literal("linked"),
    id: z.string(),
    label: z.string(),
    source: z.string(),
    nextSource: z.string(),
    pointers: optional(z.array(z.object({ name: z.string(), indexSource: z.string() }))),
    hint: optional(z.string()),
  }),
  z.object({
    kind: z.literal("heap"),
    id: z.string(),
    label: z.string(),
    source: z.string(),
    sizeSource: z.string(),
    statesSource: optional(z.string()),
    hint: optional(z.string()),
  }),
  z.object({
    kind: z.literal("scalar"),
    id: z.string(),
    label: z.string(),
    source: z.string(),
    hint: optional(z.string()),
    emphasis: optional(z.boolean()),
  }),
]);

export const PlanSchema = z.object({
  schema: z.literal(PLAN_SCHEMA),
  id: z.string().check(z.minLength(1)),
  title: z.string().check(z.minLength(1)),
  input: z.string(),
  result: z.string(),
  quote: optional(z.boolean()),
  code: z.array(z.string()),
  display: optional(
    z.object({
      language: z.string(),
      code: z.array(z.string()),
      declaration: optional(z.string()),
    }),
  ),
  legend: optional(z.array(z.object({ label: z.string(), tone: z.string() }))),
  legendLabel: optional(z.string()),
  layout: optional(
    z.object({
      canvas: z.string(),
      panels: optional(
        z.array(z.object({ id: z.string(), views: z.array(z.string()).check(z.minLength(1)) })),
      ),
    }),
  ),
  views: z.array(ViewSchema).check(z.minLength(1)),
  steps: z.array(StepSchema).check(z.minLength(1)),
});

/** The request a page may post to the plan worker: ids and field values, no code. */
export const PlanRequestSchema = z.object({
  id: z.number().check(z.int(), z.positive()),
  problemId: z.string().check(z.minLength(1)),
  approachId: z.string().check(z.minLength(1)),
  values: z.record(z.string(), z.string()),
});

/** The bit of a zod error this file reads: a path and a sentence. */
interface Issues {
  issues: Array<{ path: PropertyKey[]; message: string }>;
}

function sentence(what: string, version: number, error: Issues): string {
  const issue = error.issues[0];
  const at = issue && issue.path.length > 0 ? issue.path.join(".") : "the whole value";
  const why = issue ? issue.message : "it is not the right shape";
  return what + " does not match version " + String(version) + " at " + at + ": " + why;
}

/** Check a plan that arrived from somewhere else. Throws a sentence if it fails. */
export function parsePlan(value: unknown): Plan {
  const result = PlanSchema.safeParse(value);
  if (!result.success) throw new Error(sentence("the plan", PLAN_SCHEMA, result.error));
  return result.data as Plan;
}

/** Check a stored trace before comparing it to a fresh run. */
export function parseTrace(value: unknown): Trace {
  const result = TraceSchema.safeParse(value);
  if (!result.success) throw new Error(sentence("the trace", TRACE_SCHEMA, result.error));
  return result.data as Trace;
}
