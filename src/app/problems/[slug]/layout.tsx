import { notFound } from "next/navigation";
import { type ApproachOption } from "./visualization/ApproachViewer";
import { CaseWorkbench, type CasePlan } from "@/components/problem/CaseWorkbench";
import { Workbench } from "@/components/problem/Workbench";
import { EmptyState } from "@/components/states/EmptyState";
import { approachOf, initialValues } from "@/lib/demo";
import { caseValues } from "@/lib/case-values";
import { getDemo } from "@/lib/demos";
import { getProblem, listProblemSlugs, listProblems } from "@/lib/problems/queries";
import type { Plan } from "@/lib/plan";

export const TABS = [
  { segment: "description", label: "Description" },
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

  const all = await listProblems();
  const position = all.findIndex((item) => item.slug === problem.slug);
  const prevSlug = position > 0 ? all[position - 1].slug : null;
  const nextSlug = position >= 0 && position < all.length - 1 ? all[position + 1].slug : null;
  // "Pick a problem" points at one row chosen on the server, so it is a real link.
  const randomSlug = all.length > 0 ? all[(position + 7) % all.length].slug : null;

  // The right pane plays the demo that already exists for this problem, once per
  // case in the statement: each case's own input is what the trace runs on.
  const demo = getDemo(problem.slug);
  const defaults = demo ? initialValues(demo) : null;

  function plansFor(values: Record<string, string>): ApproachOption[] {
    if (!demo) return [];
    const options: ApproachOption[] = [];
    for (const approach of demo.approaches) {
      let plan: Plan;
      try {
        plan = approach.build(values);
      } catch {
        continue;
      }
      options.push({ id: approach.id, label: approach.label, summary: approach.summary, plan });
    }
    return options;
  }

  const cases: CasePlan[] = problem.content.examples.map((example) => {
    const values = demo ? caseValues(example.input, demo) : null;
    const approaches = values ? plansFor(values) : [];
    return {
      input: example.input,
      output: example.output,
      approaches,
      initialId: approaches.length > 0 && demo ? approachOf(demo, demo.defaultApproach).id : null,
      values,
    };
  });

  // The page still needs one run even when no case parses: the demo's own default.
  const fallback = defaults ? plansFor(defaults) : [];
  const shown: CasePlan[] = cases.length > 0 ? cases : [];
  const fallbackId = demo && fallback.length > 0 ? approachOf(demo, demo.defaultApproach).id : null;

  return (
    <Workbench
      slug={problem.slug}
      tabs={TABS}
      prevSlug={prevSlug}
      nextSlug={nextSlug}
      randomSlug={randomSlug}
      left={children}
      caseTrace={shown.map((item) => item.approaches.length > 0)}
      right={
        shown.some((item) => item.approaches.length > 0) || fallback.length > 0 ? (
          <CaseWorkbench
            slug={problem.slug}
            fields={demo ? demo.fields : null}
            cases={
              shown.length > 0
                ? shown
                : [{ input: "", output: "", approaches: fallback, initialId: fallbackId, values: defaults }]
            }
          />
        ) : (
          <EmptyState
            title="No trace yet"
            body="This problem has no demo in the repo yet, so there is nothing to play."
          />
        )
      }
    />
  );
}
