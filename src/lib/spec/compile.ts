/**
 * compile.ts - a WalkSpec in, a Plan out, with the authoring-time analysis first.
 *
 * Analysis reads the code with the TypeScript parser, which a browser bundle must
 * not pull in. So the work after analysis lives in build.ts, which the site (via
 * specToDemo) uses, and this file is analysis plus build, for the authoring
 * scripts, the gates and the tests.
 */
import { analyzeWalk } from "./analyze";
import { buildWalk, type CompileInput, type Compiled } from "./build";
import type { WalkSpec } from "./schema";

export type { CompileInput, Compiled } from "./build";

export function compileWalk(spec: WalkSpec, input: CompileInput): Compiled {
  const analysis = analyzeWalk(spec, input.entry);
  if (analysis.errors.length > 0)
    return { ok: false, stage: "analyze", errors: analysis.errors, analysis };
  return buildWalk(spec, input, analysis);
}
