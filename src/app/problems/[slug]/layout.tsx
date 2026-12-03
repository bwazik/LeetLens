import { notFound } from "next/navigation";
import { ProblemTabs } from "@/components/site/ProblemTabs";
import { getProblem, listProblemSlugs } from "@/lib/problems/queries";

export const TABS = [
  { segment: "description", label: "Description" },
  { segment: "visualization", label: "Visualization" },
  { segment: "editorial", label: "Editorial" },
  { segment: "solutions", label: "Solutions" },
] as const;

/** Built from the database, so a new published row is a new page. */
export async function generateStaticParams() {
  const slugs = await listProblemSlugs();
  return slugs.map((slug) => ({ slug }));
}

export default async function ProblemLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const problem = await getProblem(slug);
  if (!problem) notFound();

  return (
    <div className="problem">
      <div className="problem__head">
        <p className="problem__crumb">
          <span>Problems</span>
          <span className="problem__crumb-sep">/</span>
          <span>{problem.title}</span>
        </p>
        <div className="problem__title-row">
          <h1 className="problem__title">
            {problem.number}. {problem.title}
          </h1>
          {problem.difficulty ? (
            <span className={`pill pill--${problem.difficulty}`}>{problem.difficulty}</span>
          ) : null}
        </div>
        {problem.tags.length > 0 ? (
          <ul className="problem__tags">
            {problem.tags.map((tag) => (
              <li key={tag} className="chip">
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <ProblemTabs slug={problem.slug} tabs={TABS} />
      <div className="problem__body">{children}</div>
    </div>
  );
}
