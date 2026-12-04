import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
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
        body="No editorial has been written for this problem yet. The Description tab has the statement, and the Solutions tab has the approaches."
      />
    );
  }

  // The editorial arrives as markdown: headings, lists, code blocks and inline
  // code are rendered as written, never as one paragraph of raw text.
  return (
    <article className="prose-block markdown">
      <Markdown remarkPlugins={[remarkGfm]}>{problem.editorial}</Markdown>
    </article>
  );
}
