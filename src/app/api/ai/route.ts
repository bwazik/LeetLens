/**
 * LeetLens AI's one call. It runs the generator step that already exists in this
 * repo (`scripts/generate/propose.ts` over `scripts/llm/chain.ts`): the same
 * provider chain, the same prompt, the same proposal schema and the same
 * bounded retries the pipeline uses. Only the admin may call it.
 *
 * Keys stay in the server's environment; nothing here returns one.
 */
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/admin/session";
import { getProblem } from "@/lib/problems/queries";
import { chain, chainFromEnv } from "../../../../scripts/llm/chain";
import { propose } from "../../../../scripts/generate/propose";

export const maxDuration = 120;

interface Body {
  slug?: string;
  message?: string;
}

/** "191 Number of 1 Bits" -> 191 / "Number of 1 Bits". */
function parseProblem(text: string): { number: number; title: string } | null {
  const match = /^\s*#?(\d{1,4})\s*[.):-]?\s+(.{2,})$/.exec(text);
  if (!match) return null;
  const number = Number(match[1]);
  if (!number) return null;
  return { number, title: match[2].trim() };
}

export async function POST(request: Request) {
  let admin = false;
  try {
    const jar = await cookies();
    admin = await verifySessionToken(jar.get(SESSION_COOKIE)?.value);
  } catch {
    admin = false;
  }
  if (!admin) {
    return Response.json(
      { ok: false, error: "Only the admin can add problems and solution approaches." },
      { status: 403 },
    );
  }

  let body: Body = {};
  try {
    body = (await request.json()) as Body;
  } catch {
    body = {};
  }
  const message = (body.message ?? "").trim();

  let ref: { number: number; title: string; statement?: string; request?: string } | null = null;
  if (body.slug) {
    const problem = await getProblem(body.slug);
    if (problem) {
      const statement = Array.isArray(problem.content?.statement)
        ? problem.content.statement.join("\n\n")
        : "";
      ref = {
        number: problem.number,
        title: problem.title,
        statement: statement || undefined,
        request: message || undefined,
      };
    }
  }
  if (!ref) {
    const parsed = parseProblem(message);
    if (parsed) ref = { ...parsed, request: message };
  }
  if (!ref) {
    return Response.json(
      { ok: false, error: "Say which problem to add, as its number and title, e.g. 191 Number of 1 Bits." },
      { status: 400 },
    );
  }

  const tiers = chainFromEnv(process.env as unknown as Parameters<typeof chainFromEnv>[0]);
  if (tiers.length === 0) {
    return Response.json({ ok: false, error: "No provider key is set." }, { status: 503 });
  }

  try {
    const outcome = await propose(chain(tiers), ref);
    return Response.json({
      ok: true,
      provider: outcome.provider,
      model: outcome.model,
      attempts: outcome.attempts,
      proposal: outcome.proposal,
    });
  } catch (error) {
    return Response.json({ ok: false, error: String((error as Error).message).slice(0, 600) }, { status: 502 });
  }
}
