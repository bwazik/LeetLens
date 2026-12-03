import Link from "next/link";
import { notFound } from "next/navigation";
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
  const approaches = demo ? demo.approaches : [];

  if (approaches.length === 0) {
    return (
      <div className="sol-empty">
        <p className="sol-empty__text">There aren&apos;t any solutions here yet.</p>
      </div>
    );
  }

  return (
    <div className="sol-list">
      {approaches.map((approach) => (
        <Link
          key={approach.id}
          href={`/problems/${problem.slug}/solutions?solution=${approach.id}`}
          className="sol-row"
        >
          <span className="sol-row__avatar" aria-hidden="true">
            <svg viewBox="1 -1 41 41" width="20" height="20">
              <circle cx="20" cy="18" r="14" fill="none" stroke="currentColor" strokeWidth="3.2" />
              <rect x="16.9" y="14.8" width="6.2" height="6.4" rx="1.4" fill="var(--accent)" stroke="var(--accent)" strokeWidth="1.7" />
              <path d="M30 28 38.5 36.5" stroke="var(--accent)" strokeWidth="3.8" strokeLinecap="round" />
            </svg>
          </span>
          <span className="sol-row__body">
            <span className="sol-row__author">LeetLens</span>
            <span className="sol-row__title">{approach.label}</span>
            <span className="sol-row__summary">{approach.summary}</span>
            <span className="sol-row__stats">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 4v16l14-8z" />
              </svg>
              View solution
            </span>
          </span>
        </Link>
      ))}
    </div>
  );
}
