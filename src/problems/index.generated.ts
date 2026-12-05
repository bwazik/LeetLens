/**
 * Generated. Rewritten by the land step, sorted by number, never hand-edited.
 *
 * Each entry is a problem written as data (facts.json, spec.json) and adapted to
 * the DemoSpec the site already reads. The legacy folders in src/demos are not
 * listed here.
 */
import type { DemoSpec } from "../lib/demo";
import { FactsSchema, ProblemSpecSchema } from "../lib/spec/schema";
import { specToDemo } from "../lib/spec/specToDemo";
import facts11 from "./11-container-with-most-water/facts.json";
import spec11 from "./11-container-with-most-water/spec.json";

export const specProblems: DemoSpec[] = [
  specToDemo(ProblemSpecSchema.parse(spec11), FactsSchema.parse(facts11), {
    verified: "2026-12-05",
  }),
];
