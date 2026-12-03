import { notFound } from "next/navigation";
import { getProblem } from "../../_fixtures";

export default async function EditorialTab({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const problem = getProblem(slug);
  if (!problem) notFound();

  return (
    <article className="prose-block">
      <p>{problem.editorial}</p>
    </article>
  );
}
