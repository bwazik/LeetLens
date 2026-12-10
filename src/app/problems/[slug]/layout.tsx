import { notFound } from "next/navigation";
import { type ApproachOption } from "./visualization/ApproachViewer";
import { CaseWorkbench, type CasePlan } from "@/components/problem/CaseWorkbench";
import { Workbench } from "@/components/problem/Workbench";
import { EmptyState } from "@/components/states/EmptyState";
import {
  getProblem,
  getStoredBundles,
  listProblemSlugs,
  listProblems,
  type StoredBundle,
} from "@/lib/problems/queries";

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

  // The right pane plays the published traces for this problem, once per
  // stored case. Demo folders are authoring input only (never shipped); the
  // seed publishes their finished plans and bundles into the database, and
  // everything below — approaches, fields, cases — comes from there.
  const bundles: StoredBundle[] = await getStoredBundles(problem.slug);

  const written = problem.content.examples;
  const cases: CasePlan[] =
    bundles.length > 0
      ? Array.from(
          { length: Math.max(...bundles.map((bundle) => bundle.cases.length)) },
          (_, position) => {
            const approaches: ApproachOption[] = [];
            const failures: { label: string; message: string }[] = [];
            for (const bundle of bundles) {
              const stored = bundle.cases[position];
              if (stored) {
                approaches.push({
                  id: bundle.slug,
                  label: bundle.name,
                  summary: bundle.idea,
                  plan: stored.plan,
                });
              } else {
                failures.push({ label: bundle.name, message: "No stored trace for this case." });
              }
            }
            const firstPlan = approaches[0]?.plan ?? bundles[0]?.cases[position]?.plan;
            const defaultBundle = bundles.find((bundle) => bundle.isDefault);
            return {
              input: firstPlan?.input ?? "",
              output: firstPlan?.result ?? "",
              approaches,
              failures,
              initialId:
                approaches.find((option) => option.id === defaultBundle?.slug)?.id ??
                approaches[0]?.id ??
                null,
              values: bundles[0]?.cases[position]?.values ?? null,
            };
          },
        )
      : written.map((example) => ({
          input: example.input,
          output: example.output,
          approaches: [],
          initialId: null,
          values: null,
        }));

  return (
    <Workbench
      slug={problem.slug}
      leetcodeUrl={problem.leetcodeUrl}
      tabs={TABS}
      prevSlug={prevSlug}
      nextSlug={nextSlug}
      randomSlug={randomSlug}
      left={children}
      caseTrace={cases.map((item) => item.approaches.length > 0)}
      right={
        cases.some((item) => item.approaches.length > 0 || (item.failures?.length ?? 0) > 0) ? (
          <CaseWorkbench slug={problem.slug} fields={bundles[0]?.fields ?? null} cases={cases} />
        ) : (
          <div className="work__card work__card--top">
            <EmptyState
              title="No trace yet"
              body="This problem has no published trace yet, so there is nothing to play."
            />
          </div>
        )
      }
    />
  );
}
