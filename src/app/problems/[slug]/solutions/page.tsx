import Link from "next/link";
import { notFound } from "next/navigation";
import { getProblem } from "../../_fixtures";

export default async function SolutionsTab({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const problem = getProblem(slug);
  if (!problem) notFound();

  return (
    <div className="solutions">
      <Link href={`/problems/${problem.slug}/visualization`} className="solution-row">
        <span className="solution-row__name">One pass with a map</span>
        <span className="solution-row__meta">O(n) time · O(n) space</span>
        <span className="solution-row__cta">Open the visualization</span>
      </Link>
      <p className="solutions__note">
        One approach in v1. The generator adds more, each with its own trace.
      </p>
    </div>
  );
}
