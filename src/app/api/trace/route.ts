/**
 * POST /api/trace - build plans for a visitor's own input, server-side.
 *
 * The request carries only a problem slug and field values (strings). The
 * code that runs is loaded by slug from the database (the bundle the seed
 * published into `traces.plan`), never from the request: the evaluated demo
 * module is the exact code the worker used to run in the browser, parsers
 * and context builders included. Every approach is attempted; the reply
 * mirrors the worker's PlanReply shape so the client can fall back to it.
 */
import { getStoredBundles } from "@/lib/problems/queries";
import { demoFromBundle } from "@/lib/stored-trace";
import type { BuiltApproach, PlanReply } from "@/lib/stored-trace";

export const maxDuration = 30;

interface TraceBody {
  slug?: unknown;
  values?: unknown;
}

function stringsRecord(value: unknown): Record<string, string> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length > 20) return null;
  const out: Record<string, string> = {};
  for (const [name, field] of entries) {
    if (typeof field !== "string" || field.length > 5000) return null;
    out[name] = field;
  }
  return out;
}

export async function POST(request: Request) {
  let body: TraceBody = {};
  try {
    body = (await request.json()) as TraceBody;
  } catch {
    body = {};
  }
  const slug = typeof body.slug === "string" ? body.slug : "";
  const values = stringsRecord(body.values);
  if (slug === "" || slug.length > 120 || !values) {
    return Response.json(
      { ok: false, error: "Send a problem slug and its field values as text." } satisfies PlanReply,
      { status: 400 },
    );
  }

  let bundles;
  try {
    bundles = await getStoredBundles(slug);
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Stored traces could not be read.",
      } satisfies PlanReply,
      { status: 500 },
    );
  }
  const bundleText = bundles.find((bundle) => bundle.bundleText !== "")?.bundleText ?? "";
  if (bundles.length === 0 || bundleText === "") {
    return Response.json(
      {
        ok: false,
        error: "No stored trace is published for this problem yet.",
      } satisfies PlanReply,
      { status: 404 },
    );
  }

  let demo;
  try {
    demo = demoFromBundle(slug, bundleText);
  } catch (error) {
    const reply: PlanReply = {
      ok: false,
      error: error instanceof Error ? error.message : "The stored trace could not be loaded.",
    };
    return Response.json(reply, { status: 500 });
  }

  const approaches: BuiltApproach[] = [];
  let firstError = "";
  for (const approach of demo.approaches) {
    try {
      approaches.push({
        id: approach.id,
        label: approach.label,
        summary: approach.summary,
        plan: approach.build(values),
      });
    } catch (error) {
      if (!firstError) firstError = error instanceof Error ? error.message : String(error);
    }
  }
  if (approaches.length === 0) {
    const reply: PlanReply = { ok: false, error: firstError || "That input cannot be drawn." };
    return Response.json(reply);
  }

  const reply: PlanReply = {
    ok: true,
    approaches,
    defaultId: demo.defaultApproach,
    noAnswer: demo.noAnswer ? demo.noAnswer(approaches[0]?.plan.result ?? "") : false,
  };
  return Response.json(reply);
}
