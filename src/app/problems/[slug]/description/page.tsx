import { notFound } from "next/navigation";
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
      {content.statement.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}

      {content.examples.map((example, index) => (
        <div key={index} className="example">
          <p className="example__label">Example {index + 1}:</p>
          <pre className="example__io">
            <span className="example__key">Input:</span> {example.input}
            {"\n"}
            <span className="example__key">Output:</span> {example.output}
            {example.explanation ? (
              <>
                {"\n"}
                <span className="example__key">Explanation:</span> {example.explanation}
              </>
            ) : null}
          </pre>
        </div>
      ))}

      {content.constraints.length > 0 ? (
        <>
          <p className="prose-block__label">Constraints:</p>
          <ul className="constraints">
            {content.constraints.map((constraint) => (
              <li key={constraint}>
                <code>{constraint}</code>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {problem.leetcodeUrl ? (
        <p className="prose-block__source">
          <a href={problem.leetcodeUrl} rel="noreferrer">
            Statement on LeetCode
          </a>
        </p>
      ) : null}
    </article>
  );
}
