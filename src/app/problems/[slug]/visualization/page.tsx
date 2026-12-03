import { notFound } from "next/navigation";
import Player from "@/player/Player";
import { buildPlan } from "@/demos/twoSum1";
import { getProblem } from "../../_fixtures";

export default async function VisualizationTab({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const problem = getProblem(slug);
  if (!problem) notFound();

  // The plan is built on the server from the demo that already exists in the
  // repo; the player only receives the finished steps.
  const plan = buildPlan();

  return (
    <div className="visualization">
      <div className="visualization__head">
        <h2 className="visualization__title">One pass with a map</h2>
        <p className="visualization__meta">O(n) time · O(n) space · {plan.steps.length} steps</p>
      </div>
      <Player plan={plan} />
    </div>
  );
}
