import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/states/EmptyState";
import { getDemo } from "@/lib/demos";
import { getProblem } from "@/lib/problems/queries";

export default async function SolutionsTab({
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
        title="No approaches yet"
        body="This problem has no stored approach. The generator adds them in step 27."
      />
    );
  }

  return (
    <div className="solutions">
      {demo.approaches.map((approach) => (
        <Link
          key={approach.id}
          href={`/problems/${problem.slug}/visualization`}
          className="solution-row"
        >
          <span className="solution-row__name">{approach.label}</span>
          <span className="solution-row__meta">{approach.summary}</span>
          <span className="solution-row__cta">Open the visualization</span>
        </Link>
      ))}
      <p className="solutions__note">
        {demo.approaches.length} approach{demo.approaches.length === 1 ? "" : "es"} so far. The
        generator adds more, each with its own trace.
      </p>
    </div>
  );
}
