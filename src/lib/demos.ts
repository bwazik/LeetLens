import { demo as twoSum1 } from "@/demos/twoSum1";
import { demo as containsDuplicate217 } from "@/demos/containsDuplicate217";
import { demo as palindrome125 } from "@/demos/palindrome125";
import type { DemoSpec } from "@/lib/demo";
import type { Plan } from "@/lib/plan";

/**
 * Which stored demo belongs to which problem slug.
 *
 * The traces live in the repo until step 15 moves them into the database, so
 * this map is the only place the two sides meet. A problem without a demo still
 * renders: its visualization tab says the trace is not in yet.
 */
const DEMOS: Record<string, DemoSpec> = {
  "two-sum": twoSum1,
  "contains-duplicate": containsDuplicate217,
  "valid-palindrome": palindrome125,
};

export function getDemo(slug: string): DemoSpec | undefined {
  return DEMOS[slug];
}

/** The plan for one approach, built on the server from the demo's own defaults. */
export function buildDemoPlan(demo: DemoSpec, approachId: string = demo.defaultApproach): Plan {
  const approach = demo.approaches.find((item) => item.id === approachId) ?? demo.approaches[0];
  const values = Object.fromEntries(demo.fields.map((field) => [field.name, field.value]));
  return approach.build(values);
}
