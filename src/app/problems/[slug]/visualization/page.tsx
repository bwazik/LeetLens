import { notFound } from "next/navigation";
import Player from "@/player/Player";
import { EmptyState } from "@/components/states/EmptyState";
import { buildDemoPlan, getDemo } from "@/lib/demos";
import { getProblem } from "@/lib/problems/queries";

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
        body="This problem has no stored trace. The demos move into the database in step 15."
      />
    );
  }

  // The plan is built on the server from the demo that already exists in the
  // repo; the player only receives the finished steps.
  const approach =
    demo.approaches.find((item) => item.id === demo.defaultApproach) ?? demo.approaches[0];
  const plan = buildDemoPlan(demo);

  return (
    <div className="visualization">
      <div className="visualization__head">
        <h2 className="visualization__title">{approach.label}</h2>
        <p className="visualization__meta">{plan.steps.length} steps</p>
      </div>
      <Player plan={plan} />
    </div>
  );
}
