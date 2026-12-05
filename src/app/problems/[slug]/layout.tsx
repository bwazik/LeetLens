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

  function plansFor(values: Record<string, string>): {
    options: ApproachOption[];
    failures: { label: string; message: string }[];
  } {
    const options: ApproachOption[] = [];
    const failures: { label: string; message: string }[] = [];
    if (!demo) return { options, failures };
    for (const approach of demo.approaches) {
      try {
        const plan: Plan = approach.build(values);
        options.push({ id: approach.id, label: approach.label, summary: approach.summary, plan });
      } catch (error) {
        // Said on the page, not skipped: an approach that cannot draw this input is a fact the visitor sees.
        failures.push({
          label: approach.label,
          message: error instanceof Error ? error.message : "It could not be drawn.",
        });
      }
    }
    return { options, failures };
  }

  // Cases are the demo's own examples, already in the field format and checked
  // against the reference by the gates. The statement's text is only the label,
  // and only when it is the same case: same count, and where its text parses it
  // gives the same values.
  const written = problem.content.examples;
  const sameCount = demo ? written.length === demo.examples.length : false;
  function sameCase(a: Record<string, string>, b: Record<string, string>): boolean {
    return Object.keys(b).every((key) => (a[key] ?? "").replace(/\s+/g, "") === b[key].replace(/\s+/g, ""));
  }
  const cases: CasePlan[] = demo
    ? demo.examples.map((example, position) => {
        const values = { ...initialValues(demo), ...example.input };
        const { options: approaches, failures } = plansFor(values);
        const text = sameCount ? written[position] : undefined;
        const parsed = text ? caseValues(text.input, demo) : null;
        const useText = text !== undefined && (parsed === null || sameCase(parsed, values));
        return {
          input: useText
            ? text.input
            : demo.fields.map((field) => field.name + " = " + values[field.name]).join(", "),
          output: useText ? text.output : example.result,
          approaches,
          failures,
          initialId: approaches.length > 0 ? approachOf(demo, demo.defaultApproach).id : null,
          values,
        };
      })
    : written.map((example) => ({
        input: example.input,
        output: example.output,
        approaches: [],
        initialId: null,
        values: null,
      }));

  // The page still needs one run even when no case parses: the demo's own default.
  const fallbackRun = defaults ? plansFor(defaults) : { options: [], failures: [] };
  const fallback = fallbackRun.options;
  const shown: CasePlan[] = cases.length > 0 ? cases : [];
  const fallbackId = demo && fallback.length > 0 ? approachOf(demo, demo.defaultApproach).id : null;

  return (
    <Workbench
      slug={problem.slug}
      leetcodeUrl={problem.leetcodeUrl}
      tabs={TABS}
      prevSlug={prevSlug}
      nextSlug={nextSlug}
      randomSlug={randomSlug}
      left={children}
      caseTrace={shown.map((item) => item.approaches.length > 0)}
      right={
        shown.some((item) => item.approaches.length > 0 || (item.failures?.length ?? 0) > 0) ||
        fallback.length > 0 ||
        fallbackRun.failures.length > 0 ? (
          <CaseWorkbench
            slug={problem.slug}
            fields={demo ? demo.fields : null}
            cases={
              shown.length > 0
                ? shown
                : [{ input: "", output: "", approaches: fallback, failures: fallbackRun.failures, initialId: fallbackId, values: defaults }]
            }
          />
        ) : (
          <div className="work__card work__card--top">
            <EmptyState
              title="No trace yet"
              body="This problem has no demo in the repo yet, so there is nothing to play."
            />
          </div>
        )
      }
    />
  );
}
