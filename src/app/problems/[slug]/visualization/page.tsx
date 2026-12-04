import { redirect } from "next/navigation";

/**
 * The trace lives in the right pane of every problem page. This old address used
 * to draw a second copy of it in the narrow left pane, so it now sends the
 * reader to the page where the trace has its own pane.
 */
export default async function VisualizationTab({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/problems/${slug}/description`);
}
