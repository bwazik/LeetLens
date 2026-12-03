import { notFound } from "next/navigation";
import { ShareRow } from "@/components/problem/ShareRow";
import { getProblem } from "@/lib/problems/queries";

export default async function DescriptionTab({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const problem = await getProblem(slug);
  if (!problem) notFound();
  const { content } = problem;

  return (
    <article className="prose-block">
      <div className="work__head">
        <h1 className="work__title">
          {problem.number}. {problem.title}
        </h1>
        <div className="work__metarow">
          {problem.difficulty ? (
            <span className={`pill pill--${problem.difficulty} work__pill`}>{problem.difficulty}</span>
          ) : null}
          {problem.tags.length > 0 ? (
            <ul className="work__tags">
              {problem.tags.map((tag) => (
                <li key={tag} className="work__tag">
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
      {content.statement.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}

      {content.examples.map((example, index) => (
        <div key={index} className="example">
          <p className="example__label">Example {index + 1}:</p>
          <div className="example__io">
            <div>
              <strong>Input:</strong> <code>{example.input}</code>
            </div>
            <div>
              <strong>Output:</strong> <code>{example.output}</code>
            </div>
            {example.explanation ? (
              <div>
                <strong>Explanation:</strong> {example.explanation}
              </div>
            ) : null}
          </div>
        </div>
      ))}

      {content.constraints.length > 0 ? (
        <>
          <p className="prose-block__label">
            <strong>Constraints:</strong>
          </p>
          <ul className="constraints">
            {content.constraints.map((constraint) => (
              <li key={constraint}>
                <code>{constraint}</code>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <ShareRow url={problem.leetcodeUrl} />
    </article>
  );
}
