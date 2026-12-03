import { notFound } from "next/navigation";
import { EmptyState } from "@/components/states/EmptyState";
import { getProblem } from "@/lib/problems/queries";

export default async function EditorialTab({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const problem = await getProblem(slug);
  if (!problem) notFound();

  if (!problem.editorial) {
    return (
      <EmptyState
        title="No editorial yet"
        body="This problem has no editorial in the database. The admin writes it in step 22."
      />
    );
  }

  return (
    <article className="prose-block">
      <p>{problem.editorial}</p>
    </article>
  );
}
