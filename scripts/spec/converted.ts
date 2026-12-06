/**
 * A converted problem as a DemoSpec, so the gates can be run on it.
 *
 * The five legacy approaches with a conversion (CONVERSIONS in convert.ts) are the
 * corpus: they are the walks that already shipped, expressed as specs. The gates are
 * supposed to accept them, so a rule that refuses one of them is a rule that is wrong
 * in general rather than in one draft. This module builds the DemoSpec the gates take,
 * through the same compile the site uses.
 */
import type {
  ApproachSpec,
  DemoSpec,
  RunSetup,
  StateEntry,
  StructureKind,
} from "../../src/lib/demo";
import { buildWalk, type CompileInput, type Compiled } from "../../src/lib/spec/build";
import type { WalkSpec } from "../../src/lib/spec/schema";
import { convertApproach } from "./convert";

const KIND_OF: Record<string, StructureKind> = {
  array: "row",
  stack: "stack",
  queue: "queue",
  map: "map",
  set: "set",
  scalar: "scalar",
};

const ok = (compiled: ReturnType<typeof buildWalk>): Extract<Compiled, { ok: true }> => {
  if (!compiled.ok)
    throw new Error(compiled.stage + ": " + compiled.errors.join(" | "), { cause: compiled.cause });
  return compiled;
};

/** One legacy approach, rebuilt from its converted walk. */
export function convertedApproach(demo: DemoSpec, approach: ApproachSpec): ApproachSpec {
  const walk: WalkSpec = convertApproach(demo, approach);
  const compileInput = (values: Record<string, string>): CompileInput => {
    const setup = approach.setup(values);
    return {
      entry: approach.run.entry,
      args: setup.args,
      title: demo.label,
      input: JSON.stringify(setup.args),
      format: setup.format,
      maxSteps: 5000,
    };
  };
  let settled: Extract<Compiled, { ok: true }> | undefined;
  const first = (): Extract<Compiled, { ok: true }> => {
    if (settled) return settled;
    settled = ok(
      buildWalk(
        walk,
        compileInput(
          demo.fields.reduce<Record<string, string>>(
            (values, field) => ({ ...values, [field.name]: field.value }),
            {},
          ),
        ),
      ),
    );
    return settled;
  };

  const built: ApproachSpec = {
    id: approach.id,
    label: approach.label,
    summary: approach.summary,
    build: (values) => ok(buildWalk(walk, compileInput(values))).plan,
    setup: (values): RunSetup => {
      const setup = approach.setup(values);
      return { args: setup.args, context: setup.context, format: setup.format };
    },
    run: { source: walk.code.join("\n"), entry: approach.run.entry, watch: [], notes: {} },
    ...(walk.notes && Object.keys(walk.notes).length > 0 ? { whys: walk.notes } : {}),
    ...(walk.beats ? { beats: walk.beats } : {}),
  };
  Object.defineProperty(built.run, "watch", { enumerable: true, get: () => first().run.watch });
  Object.defineProperty(built, "state", {
    enumerable: true,
    get: (): StateEntry[] =>
      first().plan.views.map((view) => ({
        name: view.id,
        kind: KIND_OF[view.kind] ?? "scalar",
        view: view.id,
      })),
  });
  return built;
}

/** The problem, with one approach replaced by its converted walk and the rest dropped. */
export function convertedDemo(demo: DemoSpec, approachId: string): DemoSpec {
  const approach = demo.approaches.find((entry) => entry.id === approachId);
  if (approach === undefined)
    throw new Error(demo.id + " has no approach " + approachId + " to convert");
  return {
    ...demo,
    approaches: [convertedApproach(demo, approach)],
    defaultApproach: approach.id,
  };
}

/** Every conversion in the repo, as the demo id and the approach id it names. */
export function convertedKeys(conversions: Record<string, unknown>): [string, string][] {
  return Object.keys(conversions).map((key) => {
    const [demoId, approachId] = key.split("/");
    if (demoId === undefined || approachId === undefined)
      throw new Error("a conversion key must read <demo-id>/<approach-id>: " + key);
    return [demoId, approachId];
  });
}
