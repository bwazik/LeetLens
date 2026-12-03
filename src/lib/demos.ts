import { PROBLEMS } from "@/demos";
import type { DemoSpec } from "@/lib/demo";
import { initialValues } from "@/lib/demo";
import type { Plan } from "@/lib/plan";

/**
 * Which stored demo belongs to which problem slug.
 *
 * Every demo in the registry is keyed by the slug of the LeetCode link it
 * carries in its provenance, so the map is derived, never listed by hand: a
 * problem added to the registry is addressable at its slug on the next build.
 * The traces live in the repo until step 15 moves them into the database, so
 * this file is the only place the two sides meet.
 */
function slugOf(demo: DemoSpec): string {
  const url = demo.provenance.statement.url;
  const parts = url.split("/").filter((part) => part.length > 0);
  return parts[parts.length - 1] ?? "";
}

const DEMOS: Record<string, DemoSpec> = Object.fromEntries(
  PROBLEMS.map((demo) => [slugOf(demo), demo]),
);

export function getDemo(slug: string): DemoSpec | undefined {
  return DEMOS[slug];
}

/** The plan for one approach, built on the server from the demo's own defaults. */
export function buildDemoPlan(demo: DemoSpec, approachId: string = demo.defaultApproach): Plan {
  const approach = demo.approaches.find((item) => item.id === approachId) ?? demo.approaches[0];
  return approach.build(initialValues(demo));
}
