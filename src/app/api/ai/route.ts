/**
 * LeetLens AI's one call. It runs the generator step that already exists in this
 * repo (`scripts/generate/propose.ts` over `scripts/llm/chain.ts`): the same
 * provider chain, the same prompt, the same proposal schema and the same
 * bounded retries the pipeline uses. Only the admin may call it.
 *
 * Keys stay in the server's environment; nothing here returns one.
 */
import { parseProblem } from "@/lib/problem-ref";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/admin/session";
import { getProblem } from "@/lib/problems/queries";
import { chain, chainFromEnv } from "../../../../scripts/llm/chain";
import { selectClient } from "../../../../scripts/llm/select";
import { propose } from "../../../../scripts/generate/propose";

export const maxDuration = 120;

interface Body {
  slug?: string;
  message?: string;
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
      {
        ok: false,
        error: "Say which problem to add, as its number and title, e.g. 191 Number of 1 Bits.",
      },
      { status: 400 },
    );
  }

  const tiers = chainFromEnv(process.env as unknown as Parameters<typeof chainFromEnv>[0]);
  // What the chain did, so the panel can say plainly which providers were left out
  // (no key on this deployment) and which failed before one answered.
  const env = process.env as Record<string, string | undefined>;
  const skipped = [
    ["GEMINI_API_KEY", "gemini"],
    ["GROQ_API_KEY", "groq"],
    ["OPENCODE_API_KEY", "opencode"],
  ]
    .filter(([key]) => !env[key])
    .map(([, name]) => name + " (no key set)");
  const failed: string[] = [];
  const watched = tiers.map((tier) => ({
    ...tier,
    client: {
      async generate(request: Parameters<typeof tier.client.generate>[0]) {
        try {
          return await tier.client.generate(request);
        } catch (error) {
          failed.push(tier.name + ": " + String((error as Error).message).slice(0, 120));
          throw error;
        }
      },
    },
  }));
  const chainNote = () =>
    (skipped.length ? "Skipped: " + skipped.join(", ") + ". " : "") +
    (failed.length ? "Failed before an answer: " + failed.join("; ") + "." : "");
  if (tiers.length === 0) {
    return Response.json({ ok: false, error: "No provider key is set." }, { status: 503 });
  }

  // ROUTER=v2 routes through the router instead of the plain chain. The route's
  // own budget is 120 s, so its deadline, not the run's 8 minutes, binds here.
  const client =
    env.ROUTER === "v2"
      ? selectClient(process.env as unknown as Parameters<typeof selectClient>[0], {
          routerOptions: {
            deadlineAt: Date.now() + 110_000,
            onCall: (record) => {
              if (record.errorText)
                failed.push(record.tier.name + ": " + record.errorText.slice(0, 120));
            },
          },
        })
      : chain(watched);

  try {
    const outcome = await propose(client, ref);
    return Response.json({
      ok: true,
      provider: outcome.provider,
      model: outcome.model,
      attempts: outcome.attempts,
      chainNote: chainNote(),
      proposal: outcome.proposal,
    });
  } catch (error) {
    return Response.json(
      { ok: false, error: String((error as Error).message).slice(0, 600), chainNote: chainNote() },
      { status: 502 },
    );
  }
}
