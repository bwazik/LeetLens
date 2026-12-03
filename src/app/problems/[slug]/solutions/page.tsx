import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDemo } from "@/lib/demos";
import { approachOf } from "@/lib/demo";
import { getProblem } from "@/lib/problems/queries";
import { SolutionRows } from "@/components/problem/SolutionRows";
import { SolutionsList } from "@/components/problem/SolutionsList";

export default async function SolutionsTab({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const problem = await getProblem(slug);
  if (!problem) notFound();

  const demo = getDemo(problem.slug);
  const approaches = demo ? demo.approaches : [];

  if (!demo || approaches.length === 0) {
    return (
      <div className="sol-empty">
        <p className="sol-empty__text">There aren&apos;t any solutions here yet.</p>
      </div>
    );
  }

  const rows = approaches.map((approach) => ({
    id: approach.id,
    label: approach.label,
    summary: approach.summary,
  }));
  const fallbackId = approachOf(demo, demo.defaultApproach).id;
  const href = "/problems/" + problem.slug + "/solutions";

  return (
    <Suspense fallback={<SolutionRows rows={rows} activeId={fallbackId} href={href} />}>
      <SolutionsList rows={rows} fallbackId={fallbackId} />
    </Suspense>
  );
}
