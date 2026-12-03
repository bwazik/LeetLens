/**
 * The generator's local HTTP surface, as a plain function from request to
 * response so it can be tested without a server. A dev-only Vite plugin wires it
 * to real requests.
 *
 * Keys live only in the dependencies this is built with, on the machine running
 * the dev server. Nothing here returns one: every message that leaves is scrubbed
 * of the key values first, and the routes accept no key in a body or a URL.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { LlmClient } from "../llm/types";
import { Examples } from "./examples";
import type { GateRunner } from "./isolated";
import { runPipeline, type PipelineResult } from "./pipeline";
import { Proposal } from "./proposal";
import { propose, type ProposeOutcome } from "./propose";
import { registerProblem } from "./register";
import { describeRemoval, findRegistered, unregisterProblem } from "./unregister";

export type Mode = "live" | "replay" | "none";

export interface ServerDeps {
  root: string;
  mode: Mode;
  /** Tier names, for the status line. Names only, never keys. */
  tiers: string[];
  /** Null when no key is configured and nothing is being replayed. */
  client: () => LlmClient | null;
  /** Key values to strip from anything that leaves. */
  secrets: string[];
  runGates: GateRunner;
  changed: () => string[];
  /** Pattern names a problem may be registered under. */
  patterns: string[];
  /**
   * Told what a registration or a removal changed, after it is done. The dev server
   * drops its caches from this instead of waiting for a file watcher to notice a
   * write the server itself made, which is a promise Windows does not always keep.
   */
  onMutated?: (event: { files: string[]; reload: boolean }) => void;
  today: () => string;
  modelFolder: () => string;
}

export interface ServerRequest {
  method: string;
  /** Path with the /__generate prefix removed, e.g. `/status` or `/job/job-1`. */
  path: string;
  headers: Record<string, string | undefined>;
  body: unknown;
  /** The socket's remote address. */
  remote: string | undefined;
}

export interface ServerResponse {
  status: number;
  json: unknown;
}

/** Every file a registration or a removal rewrites, plus the folder it names. */
function registryFiles(root: string, folder: string): string[] {
  return ["src/demos/index.ts", "src/demos/patterns.ts", "src/demos/structure.test.ts"]
    .map((relative) => path.join(root, relative))
    .concat(path.join(root, "src", "demos", folder));
}

const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function hostName(value: string | undefined): string | null {
  if (!value) return null;
  const match = /^(\[[^\]]+\]|[^:]+)(?::\d+)?$/.exec(value.trim().toLowerCase());
  return match?.[1] ?? null;
}

/** Refuse anything that is not this machine talking to itself on purpose. */
export function guard(request: ServerRequest): string | null {
  if (!request.remote || !LOOPBACK.has(request.remote))
    return "this is only served to the same machine";
  const host = hostName(request.headers.host);
  if (!host || !LOCAL_HOSTS.has(host)) return "unexpected host";
  const origin = request.headers.origin;
  if (origin !== undefined) {
    try {
      if (new URL(origin).host.toLowerCase() !== request.headers.host?.toLowerCase()) {
        return "cross-origin request refused";
      }
    } catch {
      return "unreadable origin";
    }
  }
  if (request.headers["x-generate"] !== "1") return "missing the x-generate header";
  if (
    request.method === "POST" &&
    !(request.headers["content-type"] ?? "").startsWith("application/json")
  ) {
    return "send JSON";
  }
  return null;
}

export function scrub(text: string, secrets: string[]): string {
  let out = text;
  for (const secret of secrets) {
    if (secret.length >= 8) out = out.split(secret).join("[key]");
  }
  return out;
}

const Title = z.string().trim().min(3).max(80);
const Common = {
  number: z.number().int().min(1).max(99999),
  title: Title,
  statement: z.string().max(20000).optional(),
  confirmLive: z.boolean().optional(),
};
const ProposeBody = z.object(Common).strict();
const LookupBody = z
  .object({ number: z.number().int().min(0).max(99999), title: z.string().max(80) })
  .strict();
const RemoveBody = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+-\d+$/),
    confirmRemove: z.boolean(),
    /** Made by the browser so a reload mid-removal can still find the outcome. */
    removalId: z
      .string()
      .regex(/^removal-[a-z0-9-]{4,}$/)
      .optional(),
  })
  .strict();
const RunBody = z
  .object({
    ...Common,
    proposal: Proposal,
    pick: z.array(z.string()).min(1).max(3),
    examples: Examples,
    pattern: z.string().optional(),
  })
  .strict();

const RegisterBody = z
  .object({
    folder: z.string().regex(/^[A-Za-z][A-Za-z0-9]{0,60}$/),
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*-[0-9]{1,5}$/),
    pattern: z.string().trim().min(1).max(80),
  })
  .strict();

export interface JobView {
  id: string;
  state: "running" | "passed" | "failed" | "error";
  stage?: "asking" | "gates";
  attempt?: number;
  of?: number;
  result?: PipelineResult;
  error?: string;
}

/** A removal in flight, kept so the screen can pick up its outcome after a reload. */
export interface RemovalView {
  id: string;
  state: "running" | "done" | "error";
  removed: string;
  removes: string[];
  error?: string;
}

export function createGenerateServer(deps: ServerDeps): {
  handle: (request: ServerRequest) => Promise<ServerResponse>;
} {
  const jobs = new Map<string, JobView>();
  const removals = new Map<string, RemovalView>();
  let counter = 0;
  const busy = (): boolean =>
    [...jobs.values()].some((job) => job.state === "running") ||
    [...removals.values()].some((removal) => removal.state === "running");
  const say = (text: string): string => scrub(text, deps.secrets);
  /** The files are written; the caches that describe them are now wrong. */
  const mutated = (files: string[], reload: boolean): void => {
    try {
      deps.onMutated?.({ files, reload });
    } catch {
      // Dropping a dev server's caches must never turn a good registration into a failure.
    }
  };
  const fail = (status: number, error: string): ServerResponse => ({
    status,
    json: { error: say(error) },
  });

  /** Why a call that uses the model may not go ahead, or null. */
  function spendCheck(confirmLive: boolean | undefined): ServerResponse | null {
    if (deps.mode === "none") {
      return fail(
        503,
        "No key is configured and no recording is loaded, so there is no model to call.",
      );
    }
    if (deps.mode === "live" && confirmLive !== true) {
      return fail(400, "This calls the model and spends credit. It needs the go-ahead box ticked.");
    }
    return null;
  }

  async function handle(request: ServerRequest): Promise<ServerResponse> {
    const refused = guard(request);
    if (refused) return fail(403, refused);

    if (request.method === "GET" && request.path === "/status") {
      return {
        status: 200,
        json: { mode: deps.mode, tiers: deps.tiers, patterns: deps.patterns, busy: busy() },
      };
    }

    if (request.method === "GET" && request.path.startsWith("/job/")) {
      const job = jobs.get(request.path.slice("/job/".length));
      return job ? { status: 200, json: job } : fail(404, "no such job");
    }

    if (request.method === "GET" && request.path.startsWith("/removal/")) {
      const removal = removals.get(request.path.slice("/removal/".length));
      return removal ? { status: 200, json: removal } : fail(404, "no such removal");
    }

    if (request.method === "POST" && request.path === "/registered") {
      const parsed = LookupBody.safeParse(request.body);
      if (!parsed.success) return fail(400, "bad request: " + parsed.error.issues[0]?.message);
      const matches = findRegistered(deps.root, parsed.data.number, parsed.data.title).map(
        (problem) => ({ ...problem, removes: describeRemoval(deps.root, problem) }),
      );
      return { status: 200, json: { matches } };
    }

    /**
     * A run whose gates passed without a pattern leaves a folder nothing lists, so it
     * is not on the home page. This is the one click that puts it there, after the fact.
     */
    if (request.method === "POST" && request.path === "/register") {
      const parsed = RegisterBody.safeParse(request.body);
      if (!parsed.success) {
        return fail(
          400,
          "bad request: " +
            (parsed.error.issues[0]?.path.join(".") ?? "") +
            " " +
            parsed.error.issues[0]?.message,
        );
      }
      const { folder, id, pattern } = parsed.data;
      if (!deps.patterns.includes(pattern)) {
        return fail(400, 'there is no pattern named "' + pattern + '" in src/demos/patterns.ts');
      }
      const file = path.join(deps.root, "src", "demos", folder, "index.ts");
      if (!existsSync(file)) {
        return fail(
          404,
          "there is no folder src/demos/" + folder + ", so there is nothing to register",
        );
      }
      const declared = /\bid:\s*"([^"]+)"/.exec(readFileSync(file, "utf8"))?.[1];
      if (declared !== id) {
        return fail(
          400,
          "src/demos/" +
            folder +
            "/index.ts declares " +
            (declared === undefined ? "no id" : '"' + declared + '"') +
            ", not " +
            id,
        );
      }
      if (busy()) return fail(409, "a run is going; wait for it before registering anything");
      try {
        registerProblem(deps.root, { folder, id, pattern });
      } catch (error) {
        return fail(400, say((error as Error).message));
      }
      // The screen reloads the home page itself once this answers, so the caches are
      // dropped here and no reload is pushed at a page that is already leaving.
      mutated(registryFiles(deps.root, folder), false);
      return { status: 200, json: { registered: true, folder, id, pattern } };
    }

    if (request.method === "POST" && request.path === "/remove") {
      const parsed = RemoveBody.safeParse(request.body);
      if (!parsed.success) return fail(400, "bad request: " + parsed.error.issues[0]?.message);
      if (parsed.data.confirmRemove !== true) {
        return fail(400, "Removing a problem needs the confirmation. Nothing was removed.");
      }
      if (busy()) return fail(409, "a run is going; wait for it before removing anything");
      const number = Number(/-(\d+)$/.exec(parsed.data.id)?.[1]);
      const match = findRegistered(deps.root, number, "").find((p) => p.id === parsed.data.id);
      if (!match) return fail(404, "no registered problem has that id");
      if (!match.removable) return fail(400, "That one stays: " + (match.why ?? "it is protected"));
      const removes = describeRemoval(deps.root, match);
      counter += 1;
      const removal: RemovalView = {
        id: parsed.data.removalId ?? "removal-" + String(counter),
        state: "running",
        removed: match.id,
        removes,
      };
      removals.set(removal.id, removal);
      // The removal rewrites files under src/demos, which makes Vite reload the page
      // mid-request. It runs to the end regardless, and the screen asks for this
      // record by the id it made, so a reload loses neither the work nor the outcome.
      setImmediate(() => {
        try {
          unregisterProblem(deps.root, match);
          removal.state = "done";
          mutated(registryFiles(deps.root, match.folder), true);
        } catch (error) {
          removal.error = say((error as Error).message);
          removal.state = "error";
        }
      });
      return { status: 202, json: { removalId: removal.id } };
    }

    if (request.method === "POST" && request.path === "/propose") {
      const parsed = ProposeBody.safeParse(request.body);
      if (!parsed.success) return fail(400, "bad request: " + parsed.error.issues[0]?.message);
      const blocked = spendCheck(parsed.data.confirmLive);
      if (blocked) return blocked;
      const client = deps.client();
      if (!client) return fail(503, "no model is configured");
      try {
        const outcome: ProposeOutcome = await propose(client, {
          number: parsed.data.number,
          title: parsed.data.title,
          statement: parsed.data.statement,
        });
        return { status: 200, json: { outcome } };
      } catch (error) {
        return fail(502, (error as Error).message);
      }
    }

    if (request.method === "POST" && request.path === "/run") {
      const parsed = RunBody.safeParse(request.body);
      if (!parsed.success) {
        return fail(
          400,
          "bad request: " +
            (parsed.error.issues[0]?.path.join(".") ?? "") +
            " " +
            parsed.error.issues[0]?.message,
        );
      }
      const body = parsed.data;
      if (body.proposal.status !== "proposal")
        return fail(400, "that proposal is a needs-view stop; there is nothing to build");
      const proposal = body.proposal;
      const approaches = body.pick.map((id) =>
        proposal.approaches.find((approach) => approach.id === id),
      );
      if (approaches.some((approach) => approach === undefined))
        return fail(400, "pick names an approach the proposal does not have");
      if (body.pattern !== undefined && !deps.patterns.includes(body.pattern))
        return fail(400, "unknown pattern");
      const blocked = spendCheck(body.confirmLive);
      if (blocked) return blocked;
      if (busy()) return fail(409, "a run is already going");
      const client = deps.client();
      if (!client) return fail(503, "no model is configured");

      counter += 1;
      const job: JobView = { id: "job-" + String(counter), state: "running" };
      jobs.set(job.id, job);
      void runPipeline({
        root: deps.root,
        client,
        runGates: deps.runGates,
        problem: { number: body.number, title: body.title, statement: body.statement },
        approaches: approaches.filter((approach) => approach !== undefined),
        examples: body.examples,
        fields: proposal.fields,
        modelFolder: deps.modelFolder(),
        captureDir: path.join(deps.root, ".generate-debug"),
        pattern: body.pattern,
        today: deps.today(),
        changed: deps.changed,
        onProgress: (event) => {
          job.stage = event.stage;
          job.attempt = event.attempt;
          job.of = event.of;
        },
      })
        .then((result) => {
          job.result = JSON.parse(say(JSON.stringify(result))) as PipelineResult;
          job.state = result.status;
          if (result.status === "passed" && result.registered) {
            mutated(registryFiles(deps.root, result.folder), true);
          }
        })
        .catch((error: unknown) => {
          job.error = say((error as Error).message);
          job.state = "error";
        });
      return { status: 202, json: { jobId: job.id } };
    }

    return fail(404, "no such route");
  }

  return { handle };
}
