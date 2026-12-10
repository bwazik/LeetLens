/**
 * stored-trace.ts - evaluate a seeded demo bundle on the server.
 *
 * Phase 2 of moving traces into the database: the seed stores, beside each
 * problem's stored plans, a self-contained CJS bundle of its demo module
 * (`bundleText`, built by `scripts/seed/approach-rows.ts`). The trace
 * endpoint evaluates that bundle — written only by seed scripts holding the
 * service-role key, loaded here by approach id from the database, never from
 * the request — and calls the demo's own `build(values)`. Parsers, context
 * builders and result formats are therefore the demo's exact code, not a
 * re-implementation. The visitor supplies only field values (strings).
 *
 * Bundles are cached per problem slug for the life of the process. The
 * `require` handed to a bundle throws for everything except `zod`, the one
 * external the seed leaves out (publishing it 42 times would bloat every
 * payload): a bundle that needs any other module is not self-contained.
 */
import * as zod from "zod";
import * as zodMini from "zod/mini";
import type { DemoSpec } from "./demo";
import type { Plan } from "./plan";

/** One approach's built plan, as the trace endpoint answers with it. */
export interface BuiltApproach {
  id: string;
  label: string;
  summary: string;
  plan: Plan;
}

/** The trace endpoint's reply shape (also the old worker's, kept stable). */
export type PlanReply =
  | { ok: true; approaches: BuiltApproach[]; defaultId: string; noAnswer: boolean }
  | { ok: false; error: string };

const cache = new Map<string, DemoSpec>();

/** Evaluate a stored bundle CJS text into its DemoSpec, cached by slug. */
export function demoFromBundle(slug: string, bundleText: string): DemoSpec {
  const hit = cache.get(slug);
  if (hit) return hit;

  const moduleBox: { exports: Record<string, unknown> } = { exports: {} };
  const evaluate = new Function("module", "exports", "require", bundleText) as (
    m: typeof moduleBox,
    e: Record<string, unknown>,
    r: (id: string) => unknown,
  ) => void;
  evaluate(moduleBox, moduleBox.exports, (id: string) => {
    // Static allow-map: a dynamic require here becomes a context require in
    // the Next server bundle and fails ("expression is too dynamic").
    if (id === "zod") return zod;
    if (id === "zod/mini") return zodMini;
    throw new Error('stored demo tried to load "' + id + '" at runtime');
  });

  const demo = moduleBox.exports.demo as DemoSpec | undefined;
  if (!demo || typeof demo.id !== "string" || !Array.isArray(demo.approaches)) {
    throw new Error("stored demo bundle for " + slug + " does not export a demo");
  }
  cache.set(slug, demo);
  return demo;
}
