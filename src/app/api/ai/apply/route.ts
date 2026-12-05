/**
 * Hand a proposal to the background gate job.
 *
 * The gates execute model-written code in a child process with the repo on disk,
 * which a serverless function cannot do, so the job runs as a GitHub Actions
 * workflow in this repo (.github/workflows/ai-generate.yml). This route only
 * dispatches it and reports what the run did.
 */
import { parseProblem } from "@/lib/problem-ref";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/admin/session";
import { getProblem } from "@/lib/problems/queries";
import { PATTERNS } from "@/demos/patterns";
import { inputProblem } from "@/lib/ai-input";

const REPO = "bwazik/LeetLens";
const WORKFLOW = "ai-generate.yml";

async function isAdmin(): Promise<boolean> {
  try {
    const jar = await cookies();
    return await verifySessionToken(jar.get(SESSION_COOKIE)?.value);
  } catch {
    return false;
  }
}

const headers = (value: string) => ({
  Authorization: "token " + value,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
});

interface Body {
  slug?: string;
  message?: string;
  number?: number;
  title?: string;
  proposal?: unknown;
  examples?: unknown;
  pick?: string[];
  pattern?: string;
}

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return Response.json(
      { ok: false, error: "Only the admin can save an approach." },
      { status: 403 },
    );
  }
  const key = process.env.GITHUB_TOKEN ?? null;
  if (!key) {
    return Response.json(
      { ok: false, error: "GITHUB_TOKEN is not set on the site." },
      { status: 503 },
    );
  }

  let body: Body = {};
  try {
    body = (await request.json()) as Body;
  } catch {
    return Response.json({ ok: false, error: "That request had no JSON body." }, { status: 400 });
  }
  const proposal = body.proposal as
    { status?: string; approaches?: unknown; examples?: unknown; pattern?: string } | undefined;
  if (!proposal || proposal.status !== "proposal" || !Array.isArray(proposal.approaches)) {
    return Response.json({ ok: false, error: "There is no proposal to save." }, { status: 400 });
  }

  let number = body.number;
  let title = body.title;
  let pattern = body.pattern;
  if (body.slug) {
    const problem = await getProblem(body.slug);
    if (problem) {
      number = number ?? problem.number;
      title = title ?? problem.title;
      pattern = pattern ?? problem.tags[0];
    }
  }
  // A panel on the home page is naming a problem that has no row yet, so the words
  // that named it are the only source of its number and title.
  if ((!number || !title) && body.message) {
    const parsed = parseProblem(body.message);
    if (parsed) {
      number = number ?? parsed.number;
      title = title ?? parsed.title;
    }
  }
  if (!number || !title) {
    return Response.json(
      {
        ok: false,
        error:
          'This is a new problem, so I need its number and title: say it as "322 Coin Change", or type the number and title into the panel first.',
      },
      { status: 400 },
    );
  }
  if (!pattern) {
    pattern = proposal.pattern;
  }
  if (!pattern) {
    return Response.json(
      {
        ok: false,
        error:
          'This problem has no pattern to register under. Name the pattern in the request (for example "pattern: Dynamic Programming"), or open the panel on an existing problem page.',
      },
      { status: 400 },
    );
  }

  // The registry only takes a pattern that is already named, and the run finds that
  // out after the model has been paid for. Say it here, before anything is spent.
  if (!PATTERNS.some((entry) => entry.name === pattern)) {
    return Response.json(
      {
        ok: false,
        error:
          'There is no pattern called "' +
          pattern +
          '". Pick one that exists: ' +
          PATTERNS.map((entry) => entry.name).join(", ") +
          ".",
      },
      { status: 400 },
    );
  }

  const pick = body.pick?.length
    ? body.pick
    : (proposal.approaches as { id: string }[]).map((a) => a.id);
  const examples = body.examples ?? proposal.examples ?? [];

  // These go to the job as workflow inputs. Check them before they leave the site.
  const bad = inputProblem({
    number,
    title,
    pick,
    pattern,
    patterns: PATTERNS.map((entry) => entry.name),
  });
  if (bad) return Response.json({ ok: false, error: bad }, { status: 400 });

  const dispatched = await fetch(
    `https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`,
    {
      method: "POST",
      headers: { ...headers(key), "content-type": "application/json" },
      body: JSON.stringify({
        ref: "main",
        inputs: {
          number: String(number),
          title,
          proposal: JSON.stringify(proposal),
          examples: JSON.stringify(examples),
          pick: pick.join(","),
          pattern,
          // A panel opened on a problem page adds an approach to that folder; a panel
          // on the home page is naming a problem that has no folder yet.
          mode: body.slug ? "merge" : "new",
        },
      }),
    },
  );
  if (dispatched.status !== 204) {
    return Response.json(
      { ok: false, error: "GitHub refused the run: " + (await dispatched.text()).slice(0, 300) },
      { status: 502 },
    );
  }

  await new Promise((resolve) => setTimeout(resolve, 2500));
  const runs = await fetch(
    `https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/runs?per_page=1`,
    { headers: headers(key) },
  );
  const list = (await runs.json()) as {
    workflow_runs?: { id: number; html_url: string; status: string }[];
  };
  const run = list.workflow_runs?.[0];
  return Response.json({
    ok: true,
    runId: run?.id ?? null,
    url: run?.html_url ?? `https://github.com/${REPO}/actions/workflows/${WORKFLOW}`,
    status: run?.status ?? "queued",
  });
}

export async function GET(request: Request) {
  if (!(await isAdmin())) {
    return Response.json({ ok: false, error: "Only the admin can read a run." }, { status: 403 });
  }
  const key = process.env.GITHUB_TOKEN ?? null;
  if (!key)
    return Response.json(
      { ok: false, error: "GITHUB_TOKEN is not set on the site." },
      { status: 503 },
    );

  const id = new URL(request.url).searchParams.get("run");
  if (!id) return Response.json({ ok: false, error: "No run id." }, { status: 400 });

  const res = await fetch(`https://api.github.com/repos/${REPO}/actions/runs/${id}`, {
    headers: headers(key),
  });
  if (!res.ok)
    return Response.json({ ok: false, error: "GitHub could not read that run." }, { status: 502 });
  const run = (await res.json()) as { status: string; conclusion: string | null; html_url: string };

  // A failed run can mean two very different things: the gates said no, and the
  // model's output was thrown away, or the work passed and only the landing on
  // main failed. The panel has to tell them apart, so read which step failed and
  // carry the reason back with it.
  let stage: "gates" | "landing" | null = null;
  let reason: string | null = null;
  if (run.conclusion === "failure") {
    const jobsRes = await fetch(`https://api.github.com/repos/${REPO}/actions/runs/${id}/jobs`, {
      headers: headers(key),
    });
    if (jobsRes.ok) {
      const jobs = (await jobsRes.json()) as {
        jobs?: {
          id: number;
          conclusion: string | null;
          steps?: { name: string; conclusion: string | null }[];
        }[];
      };
      const job = jobs.jobs?.find((one) => one.conclusion === "failure") ?? jobs.jobs?.[0];
      const step = job?.steps?.find((one) => one.conclusion === "failure");
      stage = step?.name === "Commit what passed" ? "landing" : "gates";
      reason = step?.name ?? null;
      if (stage === "gates" && job?.id) {
        const logRes = await fetch(
          `https://api.github.com/repos/${REPO}/actions/jobs/${String(job.id)}/logs`,
          { headers: headers(key) },
        );
        if (logRes.ok) {
          const text = await logRes.text();
          const lines = text
            .split("\n")
            .map((line) => line.replace(/\u001b\[[0-9;]*m/g, "").trim());
          // The run prints its verdict as JSON: "reason" says why, "gates" is the gate
          // line (empty when no gate ran). Say the reason first, then the gates.
          const field = (name: string): string | null => {
            for (const line of [...lines].reverse()) {
              const found = new RegExp('^"' + name + '":\\s*"(.*)",?$').exec(
                line.replace(/^\S+Z\s*/, ""),
              );
              if (found?.[1]) return found[1].replace(/\\"/g, '"');
            }
            return null;
          };
          const said = field("reason");
          const gateLine = field("gates");
          const verdict = said ? (gateLine ? said + " Gates: " + gateLine : said) : gateLine;
          const hit = verdict
            ? verdict
            : [...lines]
                .reverse()
                .find(
                  (line) =>
                    line.length > 0 &&
                    !line.startsWith("##[") &&
                    /gate|reject|✗|not saved|failed/i.test(line),
                );
          if (hit) reason = hit.replace(/^\S+Z\s*/, "").slice(0, 400);
        }
      }
    }
  }

  return Response.json({
    ok: true,
    status: run.status,
    conclusion: run.conclusion,
    stage,
    reason,
    url: run.html_url,
  });
}
