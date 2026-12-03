import { notFound } from "next/navigation";
import { ProblemTabs } from "@/components/site/ProblemTabs";
import { PROBLEMS, TABS, getProblem } from "../_fixtures";

export function generateStaticParams() {
  return PROBLEMS.map((problem) => ({ slug: problem.slug }));
}

export default async function ProblemLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const problem = getProblem(slug);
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
          <span className={`pill pill--${problem.difficulty}`}>{problem.difficulty}</span>
        </div>
        <ul className="problem__tags">
          {problem.tags.map((tag) => (
            <li key={tag} className="chip">
              {tag}
            </li>
          ))}
        </ul>
      </div>
      <ProblemTabs slug={problem.slug} tabs={TABS} />
      <div className="problem__body">{children}</div>
    </div>
  );
}
