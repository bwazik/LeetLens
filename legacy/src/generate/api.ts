/**
 * The browser's side of the generator. It talks to one local route and holds no
 * secret: there is no key in this file, in a request or in a response, because the
 * keys live in the dev server's environment and never cross this line.
 */
export type Mode = "live" | "replay" | "none";

export interface Status {
  mode: Mode;
  tiers: string[];
  patterns: string[];
  busy: boolean;
}

export interface ApproachView {
  id: string;
  label: string;
  summary: string;
  walk: string;
  canvas: string;
  rail: string[];
  beats: number;
}

export interface ExampleView {
  input: Record<string, string>;
  result: string;
}

export type ProposalView =
  | { status: "proposal"; approaches: ApproachView[]; fields: string[]; examples: ExampleView[] }
  | { status: "needs-view"; reason: string; missing: string };

export interface ProposeOutcomeView {
  proposal: ProposalView;
  attempts: number;
  provider: string;
  model: string;
  usage: { input: number; output: number };
}

export type ResultView =
  | {
      status: "passed";
      id: string;
      folder: string;
      attempts: number;
      registered: boolean;
      gates: string;
      files: string[];
    }
  | { status: "failed"; id: string; attempts: number; reason: string; gates: string };

export interface JobView {
  id: string;
  state: "running" | "passed" | "failed" | "error";
  stage?: "asking" | "gates";
  attempt?: number;
  of?: number;
  result?: ResultView;
  error?: string;
}

export interface RegisteredView {
  folder: string;
  id: string;
  label: string;
  pattern?: string;
  emptiesPattern: boolean;
  removable: boolean;
  why?: string;
  /** Plain sentences naming everything a removal deletes. */
  removes: string[];
}

export interface RemovalView {
  id: string;
  state: "running" | "done" | "error";
  removed: string;
  removes: string[];
  error?: string;
}

export interface ProblemFields {
  number: number;
  title: string;
  statement?: string;
}

export interface RunRequest extends ProblemFields {
  proposal: ProposalView;
  pick: string[];
  examples: ExampleView[];
  pattern?: string;
}

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

export class GenerateError extends Error {}

export function createApi(fetcher: Fetcher = (url, init) => fetch(url, init)) {
  async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await fetcher("/__generate" + path, {
        method,
        headers: { "x-generate": "1", "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new GenerateError("Could not reach the local generator. Is the dev server running?");
    }
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new GenerateError("The local generator sent something that is not JSON.");
    }
    if (!response.ok) {
      const said = (payload as { error?: unknown }).error;
      throw new GenerateError(typeof said === "string" ? said : "The request failed.");
    }
    return payload as T;
  }

  return {
    status: () => call<Status>("GET", "/status"),
    propose: (problem: ProblemFields, confirmLive: boolean) =>
      call<{ outcome: ProposeOutcomeView }>("POST", "/propose", { ...problem, confirmLive }).then(
        (reply) => reply.outcome,
      ),
    run: (request: RunRequest, confirmLive: boolean) =>
      call<{ jobId: string }>("POST", "/run", { ...request, confirmLive }).then(
        (reply) => reply.jobId,
      ),
    registered: (number: number, title: string) =>
      call<{ matches: RegisteredView[] }>("POST", "/registered", { number, title }).then(
        (reply) => reply.matches,
      ),
    /** Put a folder that passed the gates but was never listed onto the home page. */
    register: (folder: string, id: string, pattern: string) =>
      call<{ registered: boolean; folder: string; id: string; pattern: string }>(
        "POST",
        "/register",
        { folder, id, pattern },
      ),
    remove: (id: string, removalId: string) =>
      call<{ removalId: string }>("POST", "/remove", {
        id,
        confirmRemove: true,
        removalId,
      }).then((reply) => reply.removalId),
    removal: (id: string) => call<RemovalView>("GET", "/removal/" + encodeURIComponent(id)),
    job: (id: string) => call<JobView>("GET", "/job/" + encodeURIComponent(id)),
  };
}

export type Api = ReturnType<typeof createApi>;
