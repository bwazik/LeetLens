import { notFound } from "next/navigation";
import { EmptyState } from "@/components/states/EmptyState";
import { approachOf, initialValues } from "@/lib/demo";
import { getDemo } from "@/lib/demos";
import { getProblem } from "@/lib/problems/queries";
import type { Plan } from "@/lib/plan";
import ApproachViewer, { type ApproachOption } from "./ApproachViewer";

export default async function VisualizationTab({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const problem = await getProblem(slug);
  if (!problem) notFound();

  const demo = getDemo(problem.slug);
  if (!demo) {
    return (
      <EmptyState
        title="No trace yet"
        body="This problem has no demo in the repo yet, so there is nothing to play."
      />
    );
  }

  // The plans are built on the server from the demos that already exist in the
  // repo; the player only receives finished steps. An approach whose defaults
  // cannot be drawn is left out rather than taking the page down.
  const values = initialValues(demo);
  const options: ApproachOption[] = [];
  for (const approach of demo.approaches) {
    let plan: Plan;
    try {
      plan = approach.build(values);
    } catch {
      continue;
    }
    options.push({ id: approach.id, label: approach.label, summary: approach.summary, plan });
  }

  if (options.length === 0) {
    return (
      <EmptyState
        title="No trace yet"
        body="The demo for this problem could not draw its default input, so there is nothing to play."
      />
    );
  }

  return (
    <ApproachViewer
      approaches={options}
      initialId={approachOf(demo, demo.defaultApproach).id}
    />
  );
}
