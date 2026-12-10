import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getProblem, getStoredBundles } from "@/lib/problems/queries";
import { SolutionRows } from "@/components/problem/SolutionRows";
import { SolutionsList } from "@/components/problem/SolutionsList";

export default async function SolutionsTab({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const problem = await getProblem(slug);
  if (!problem) notFound();

  const bundles = await getStoredBundles(problem.slug);
  if (bundles.length === 0) {
    return (
      <div className="sol-empty">
        <p className="sol-empty__text">There aren&apos;t any solutions here yet.</p>
      </div>
    );
  }

  const rows = bundles.map((bundle) => ({
    id: bundle.slug,
    label: bundle.name,
    summary: bundle.idea,
  }));
  const fallbackId = bundles.find((bundle) => bundle.isDefault)?.slug ?? bundles[0]?.slug ?? "";
  const href = "/problems/" + problem.slug + "/solutions";

  return (
    <Suspense fallback={<SolutionRows rows={rows} activeId={fallbackId} href={href} />}>
      <SolutionsList rows={rows} fallbackId={fallbackId} />
    </Suspense>
  );
}
