import fs from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { PROBLEMS } from "@/demos";
import { approachOf, initialValues, type DemoSpec } from "@/lib/demo";
import { findDemo, stepIndex, type PreviewQuery } from "@/lib/preview/resolve";
import { specToDemo } from "@/lib/spec/specToDemo";
import { FactsSchema, ProblemSpecSchema } from "@/lib/spec/schema";
import PreviewPane from "./PreviewPane";

/**
 * One problem, one step, drawn by the real renderer.
 *
 * This exists because the evidence for a landed problem has to be the product's
 * own picture. A hand-written page that re-draws the steps is a second renderer,
 * and it drifts: it did, and a flat chip row was reported as a stack.
 *
 * /preview?number=20&step=2   a drafted problem from src/problems
 * /preview?problem=level-order-102&mid=1   any demo the site already has
 *
 * Off in production unless LEETLENS_PREVIEW=1: it is a tool, not a page.
 */

function drafts(): DemoSpec[] {
  const root = path.join(process.cwd(), "src", "problems");
  let entries: string[] = [];
  try {
    entries = fs.readdirSync(root);
  } catch {
    return [];
  }
  const out: DemoSpec[] = [];
  for (const entry of entries) {
    const dir = path.join(root, entry);
    const specPath = path.join(dir, "spec.json");
    const factsPath = path.join(dir, "facts.json");
    if (!fs.existsSync(specPath) || !fs.existsSync(factsPath)) continue;
    try {
      const spec = ProblemSpecSchema.parse(JSON.parse(fs.readFileSync(specPath, "utf8")));
      const facts = FactsSchema.parse(JSON.parse(fs.readFileSync(factsPath, "utf8")));
      out.push(specToDemo(spec, facts, { verified: "draft" }));
    } catch {
      continue;
    }
  }
  return out;
}

export default async function PreviewPage({
  searchParams,
}: {
  searchParams: Promise<PreviewQuery>;
}) {
  if (process.env.NODE_ENV === "production" && process.env.LEETLENS_PREVIEW !== "1") notFound();
  const query = await searchParams;
  const demo = findDemo([...drafts(), ...PROBLEMS], query);
  if (!demo) {
    return (
      <p className="work__note">
        Nothing matched. Name a demo id or a problem number, e.g. /preview?number=20.
      </p>
    );
  }
  const approach = approachOf(demo, demo.defaultApproach);
  const example = query.example !== undefined ? demo.examples[Number(query.example)] : undefined;
  let plan;
  try {
    plan = approach.build(example ? example.input : initialValues(demo));
  } catch (error) {
    return <pre className="work__note">{String(error)}</pre>;
  }
  return <PreviewPane plan={plan} step={stepIndex(plan.steps.length, query)} />;
}
