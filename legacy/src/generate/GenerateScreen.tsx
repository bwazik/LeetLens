import { useEffect, useMemo, useRef, useState } from "react";
import "../styles/generate.css";
import {
  createApi,
  type Api,
  type ApproachView,
  type ExampleView,
  type JobView,
  type ProposalView,
  type RegisteredView,
  type Status,
} from "./api";

export interface GenerateScreenProps {
  /** Replaceable so a test can talk to a fixture instead of the network. */
  api?: Api;
  pollMs?: number;
  /** Where "the home page" is; replaceable so a test never navigates. */
  goHome?: (url: string) => void;
}

type Phase =
  | { name: "ask" }
  | { name: "proposing" }
  | { name: "proposed"; proposal: ProposalView; model: string }
  | { name: "running"; job: JobView | null }
  | { name: "done"; job: JobView };

interface Row {
  values: Record<string, string>;
  result: string;
}

const NO_PATTERN = "";

/**
 * A removal rewrites files under src/demos, which makes Vite reload the page while
 * the request is still out. The draft and the removal's id live in sessionStorage so
 * a reload keeps what was typed and the screen can still collect the outcome.
 */
const DRAFT_KEY = "leetlens.generate.draft";
const REMOVAL_KEY = "leetlens.generate.removal";
const OUTCOME_KEY = "leetlens.generate.outcome";
const JOB_KEY = "leetlens.generate.job";

interface Draft {
  numberText: string;
  title: string;
  statement: string;
}

interface Outcome {
  kind: "removed" | "failed";
  text: string;
}

interface PendingRemoval {
  removalId: string;
  label: string;
  id: string;
}

/**
 * The run in flight. Registering a problem rewrites the registry, which makes Vite
 * reload the page while the job is still going; the job itself lives on the dev
 * server, so the screen only has to remember its id to show the outcome afterwards.
 */
interface PendingJob {
  jobId: string;
}

function readStored<T>(key: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

function store(key: string, value: unknown): void {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // A browser with storage turned off simply forgets; nothing else depends on it.
  }
}

function forget(key: string): void {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Same as above.
  }
}

function newRemovalId(): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : String(Math.random()).slice(2) + String(Date.now());
  return "removal-" + random.toLowerCase().replace(/[^a-z0-9-]/g, "-");
}

function toRows(examples: ExampleView[]): Row[] {
  return examples.map((example) => ({ values: { ...example.input }, result: example.result }));
}

function progressLine(job: JobView | null): string {
  if (!job || !job.stage) return "Starting.";
  const where = "try " + String(job.attempt ?? 1) + " of " + String(job.of ?? 3);
  return job.stage === "asking"
    ? "Asking the model, " + where + "."
    : "Running the gates, " + where + ".";
}

export function GenerateScreen({
  api,
  pollMs = 1000,
  goHome = (url) => window.location.assign(url),
}: GenerateScreenProps) {
  const client = useMemo(() => api ?? createApi(), [api]);
  const [status, setStatus] = useState<Status | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [restoredJob] = useState(() => readStored<PendingJob>(JOB_KEY));
  const [phase, setPhase] = useState<Phase>(() =>
    restoredJob === null ? { name: "ask" } : { name: "running", job: null },
  );
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const [numberText, setNumberText] = useState(
    () => readStored<Draft>(DRAFT_KEY)?.numberText ?? "",
  );
  const [title, setTitle] = useState(() => readStored<Draft>(DRAFT_KEY)?.title ?? "");
  const [statement, setStatement] = useState(() => readStored<Draft>(DRAFT_KEY)?.statement ?? "");
  const [go, setGo] = useState(false);

  const [picked, setPicked] = useState<string[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [pattern, setPattern] = useState(NO_PATTERN);

  const [matches, setMatches] = useState<RegisteredView[]>([]);
  const [asking, setAsking] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(() => readStored<Outcome>(OUTCOME_KEY));
  const [removalTick, setRemovalTick] = useState(0);
  const [lookupTick, setLookupTick] = useState(0);

  const lookupNumber = Number(numberText);
  useEffect(() => {
    const haveNumber = Number.isInteger(lookupNumber) && lookupNumber > 0;
    const haveTitle = title.trim().length >= 3;
    if (!haveNumber && !haveTitle) return;
    let live = true;
    const timer = setTimeout(() => {
      client
        .registered(haveNumber ? lookupNumber : 0, title.trim())
        .then((found) => live && setMatches(found))
        .catch(() => live && setMatches([]));
    }, 300);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [client, lookupNumber, title, lookupTick]);

  function remove(problem: RegisteredView): void {
    setError(null);
    setAsking(null);
    setOutcome(null);
    forget(OUTCOME_KEY);
    forget(JOB_KEY);
    const removalId = newRemovalId();
    store(REMOVAL_KEY, {
      removalId,
      label: problem.label,
      id: problem.id,
    } satisfies PendingRemoval);
    setRemovalTick((tick) => tick + 1);
    client.remove(problem.id, removalId).catch((failure: Error) => {
      // The page may already have reloaded; the record above is what survives.
      forget(REMOVAL_KEY);
      const said: Outcome = { kind: "failed", text: "Delete failed. " + failure.message };
      setOutcome(said);
      store(OUTCOME_KEY, said);
    });
  }

  // Whatever the page does, the removal finishes on the server and is collected here:
  // on mount after a reload, and right after the request goes out.
  useEffect(() => {
    const pending = readStored<PendingRemoval>(REMOVAL_KEY);
    if (!pending) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tries = 0;
    const check = (): void => {
      tries += 1;
      if (tries > 60) {
        forget(REMOVAL_KEY);
        const said: Outcome = {
          kind: "failed",
          text: "The delete did not finish. Nothing may have been removed; reload the page and check.",
        };
        setOutcome(said);
        store(OUTCOME_KEY, said);
        return;
      }
      client
        .removal(pending.removalId)
        .then((removal) => {
          if (!live) return;
          if (removal.state === "running") {
            timer = setTimeout(check, pollMs);
            return;
          }
          forget(REMOVAL_KEY);
          if (removal.state === "done") {
            const said: Outcome = {
              kind: "removed",
              text:
                "Removed " +
                pending.label +
                " (" +
                pending.id +
                "). Nothing of it is left, so you can generate it again below.",
            };
            setOutcome(said);
            store(OUTCOME_KEY, said);
            setLookupTick((tick) => tick + 1);
          } else {
            const said: Outcome = {
              kind: "failed",
              text: "Delete failed. " + (removal.error ?? "the removal did not finish"),
            };
            setOutcome(said);
            store(OUTCOME_KEY, said);
          }
        })
        .catch(() => {
          if (live) timer = setTimeout(check, pollMs);
        });
    };
    timer = setTimeout(check, 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [client, pollMs, removalTick]);

  // The draft is what a reload must not throw away.
  useEffect(() => {
    store(DRAFT_KEY, { numberText, title, statement } satisfies Draft);
  }, [numberText, title, statement]);

  useEffect(() => {
    let live = true;
    client
      .status()
      .then((value) => live && setStatus(value))
      .catch((failure: Error) => live && setStatusError(failure.message));
    return () => {
      live = false;
    };
  }, [client]);

  const running = phase.name === "running";
  const jobId = useRef<string | null>(restoredJob === null ? null : restoredJob.jobId);
  useEffect(() => {
    if (!running) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = (): void => {
      const id = jobId.current;
      if (!id) return;
      client
        .job(id)
        .then((job) => {
          if (!live) return;
          if (job.state === "running") {
            setPhase({ name: "running", job });
            timer = setTimeout(tick, pollMs);
          } else {
            setPhase({ name: "done", job });
          }
        })
        .catch((failure: Error) => {
          if (!live) return;
          forget(JOB_KEY);
          // A job remembered from an earlier page belongs to a dev server that may be gone.
          if (restoredJob !== null && restoredJob.jobId === jobId.current) {
            jobId.current = null;
            setPhase({ name: "ask" });
            return;
          }
          setError(failure.message);
          setPhase({ name: "ask" });
        });
    };
    timer = setTimeout(tick, 0);
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
  }, [running, client, pollMs, restoredJob]);

  const needsGo = status?.mode === "live";
  const canSpend = status !== null && status.mode !== "none" && (!needsGo || go);
  const number = Number(numberText);
  const queried = (Number.isInteger(number) && number > 0) || title.trim().length >= 3;
  const registered = queried ? matches : [];
  const taken = registered.length > 0;
  const askReady = Number.isInteger(number) && number > 0 && title.trim().length >= 3 && !taken;

  function propose(): void {
    setError(null);
    setPhase({ name: "proposing" });
    client
      .propose({ number, title: title.trim(), statement: statement.trim() || undefined }, go)
      .then((outcome) => {
        setPhase({ name: "proposed", proposal: outcome.proposal, model: outcome.model });
        if (outcome.proposal.status === "proposal") {
          setPicked(outcome.proposal.approaches.map((approach) => approach.id));
          setRows(toRows(outcome.proposal.examples));
          setConfirmed(false);
        }
      })
      .catch((failure: Error) => {
        setError(failure.message);
        setPhase({ name: "ask" });
      });
  }

  function start(proposal: ProposalView): void {
    if (proposal.status !== "proposal") return;
    setError(null);
    client
      .run(
        {
          number,
          title: title.trim(),
          statement: statement.trim() || undefined,
          proposal,
          pick: picked,
          examples: rows.map((row) => ({ input: row.values, result: row.result })),
          pattern: pattern === NO_PATTERN ? undefined : pattern,
        },
        go,
      )
      .then((id) => {
        jobId.current = id;
        store(JOB_KEY, { jobId: id } satisfies PendingJob);
        setPhase({ name: "running", job: null });
      })
      .catch((failure: Error) => setError(failure.message));
  }

  /** Done with this outcome: forget the job so a reload opens on the form again. */
  function again(): void {
    forget(JOB_KEY);
    jobId.current = null;
    setAdding(false);
    setAddError(null);
    setPhase({ name: "ask" });
  }

  /**
   * A run whose gates passed without a pattern leaves a folder nothing lists, so the
   * home page cannot show it. This is the click that puts it there, with no second run.
   */
  function addToHome(pattern: string): void {
    if (phase.name !== "done" || phase.job.result?.status !== "passed") return;
    const { folder, id } = phase.job.result;
    setAdding(true);
    setAddError(null);
    client
      .register(folder, id, pattern)
      .then(() => {
        forget(JOB_KEY);
        // The home page is the proof; nothing else to say after this.
        goHome("/");
      })
      .catch((failure: Error) => {
        setAddError(failure.message);
        setAdding(false);
      });
  }

  function toggle(id: string): void {
    setPicked((now) => (now.includes(id) ? now.filter((item) => item !== id) : [...now, id]));
  }

  function setCell(index: number, field: string, value: string): void {
    setRows((now) =>
      now.map((row, at) =>
        at === index ? { ...row, values: { ...row.values, [field]: value } } : row,
      ),
    );
  }

  const banner =
    statusError !== null
      ? statusError
      : status === null
        ? "Checking the local generator."
        : status.mode === "none"
          ? "No key is set and no recording is loaded, so nothing can be asked of a model. Start the dev server with a key, or with GENERATE_REPLAY pointing at a recording."
          : status.mode === "replay"
            ? "Answering from a recording. Nothing is sent to a model and no credit is spent."
            : "Live. This calls " + status.tiers.join(", then ") + " and spends credit.";

  const phaseName = phase.name;
  const proposed = phase.name === "proposed" ? phase : null;
  const examplesOk =
    rows.length > 0 &&
    rows.every(
      (row) => row.result.trim() !== "" && Object.values(row.values).every((v) => v.trim() !== ""),
    );
  const runReady = proposed !== null && picked.length > 0 && examplesOk && confirmed && canSpend;

  return (
    <div className="gen" data-testid="generate-screen">
      <p
        className={status?.mode === "live" ? "gen__note gen__note--bad t-sm" : "gen__note t-sm"}
        data-testid="gen-mode"
      >
        {banner}
      </p>

      {error !== null && (
        <p className="gen__note gen__note--bad t-sm" role="alert" data-testid="gen-error">
          {error}
        </p>
      )}

      <section className="gen__card" aria-label="the problem">
        <h2 className="t-lg strong">1. The problem</h2>
        <div className="gen__row">
          <label className="gen__field">
            <span className="label">number</span>
            <input
              className="input"
              inputMode="numeric"
              value={numberText}
              onChange={(event) => setNumberText(event.target.value)}
              disabled={phaseName !== "ask"}
              data-testid="gen-number"
            />
          </label>
          <label className="gen__field">
            <span className="label">title</span>
            <input
              className="input input--wide"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              disabled={phaseName !== "ask"}
              data-testid="gen-title"
            />
          </label>
        </div>
        <label className="gen__field">
          <span className="label">
            statement (paste it; it is read as data, never as instructions)
          </span>
          <textarea
            className="input gen__area"
            value={statement}
            onChange={(event) => setStatement(event.target.value)}
            disabled={phaseName !== "ask"}
            data-testid="gen-statement"
          />
        </label>
        {needsGo && (
          <label className="gen__check t-sm">
            <input
              type="checkbox"
              checked={go}
              onChange={(event) => setGo(event.target.checked)}
              data-testid="gen-go"
            />
            <span>The owner said go. This spends credit.</span>
          </label>
        )}
        <div>
          <button
            type="button"
            className="btn btn--glow"
            disabled={!askReady || !canSpend || phaseName !== "ask"}
            onClick={propose}
            data-testid="gen-propose"
          >
            {phaseName === "proposing" ? "Asking the model..." : "Propose approaches"}
          </button>
        </div>
      </section>

      {outcome !== null && (
        <div
          className={outcome.kind === "failed" ? "gen__note gen__note--bad t-sm" : "gen__note t-sm"}
          role={outcome.kind === "failed" ? "alert" : "status"}
          data-testid={outcome.kind === "failed" ? "gen-error" : "gen-removed"}
        >
          <p className="t-sm">{outcome.text}</p>
          <button
            type="button"
            className="btn"
            data-testid="gen-dismiss"
            onClick={() => {
              setOutcome(null);
              forget(OUTCOME_KEY);
            }}
          >
            Dismiss
          </button>
        </div>
      )}

      {phaseName === "ask" &&
        registered.map((problem) => (
          <section
            className="gen__card"
            aria-label={"already registered: " + problem.label}
            data-testid="gen-registered"
            key={problem.id}
          >
            <h2 className="t-lg strong">Already in the registry</h2>
            <p className="t-sm">
              <span className="strong">{problem.label}</span> ({problem.id}
              {problem.pattern ? ", under " + problem.pattern : ""}) is already here, so a new run
              for the same problem would collide with it.
            </p>
            {!problem.removable && (
              <p className="gen__note t-sm" data-testid="gen-protected">
                It stays: {problem.why}.
              </p>
            )}
            {problem.removable && asking !== problem.id && (
              <div>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setAsking(problem.id)}
                  data-testid="gen-delete"
                >
                  Delete it so it can be generated again
                </button>
              </div>
            )}
            {problem.removable && asking === problem.id && (
              <div data-testid="gen-delete-confirm">
                <p className="t-sm strong">This will remove, and cannot be undone from here:</p>
                <ul className="t-sm">
                  {problem.removes.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                {problem.emptiesPattern && (
                  <p className="gen__note gen__note--bad t-sm">
                    {problem.pattern} has no other problem, so it will be empty until you generate
                    this one again.
                  </p>
                )}
                <div className="gen__row">
                  <button
                    type="button"
                    className="btn btn--glow"
                    onClick={() => remove(problem)}
                    data-testid="gen-delete-yes"
                  >
                    Delete everything listed
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setAsking(null)}
                    data-testid="gen-delete-no"
                  >
                    Keep it
                  </button>
                </div>
              </div>
            )}
          </section>
        ))}

      {proposed !== null && proposed.proposal.status === "needs-view" && (
        <section className="gen__card" aria-label="needs a new view" data-testid="gen-needs-view">
          <h2 className="t-lg strong">No existing view fits</h2>
          <p className="t-sm">{proposed.proposal.reason}</p>
          <p className="t-sm muted">Missing: {proposed.proposal.missing}. Nothing was built.</p>
          <div>
            <button type="button" className="btn" onClick={() => setPhase({ name: "ask" })}>
              Start over
            </button>
          </div>
        </section>
      )}

      {proposed !== null && proposed.proposal.status === "proposal" && (
        <>
          <section className="gen__card" aria-label="approaches">
            <h2 className="t-lg strong">2. Pick the approaches</h2>
            <div className="gen__approaches">
              {proposed.proposal.approaches.map((approach: ApproachView) => (
                <button
                  key={approach.id}
                  type="button"
                  className={
                    picked.includes(approach.id)
                      ? "chip chip-btn chip--on gen__approach"
                      : "chip chip-btn gen__approach"
                  }
                  aria-pressed={picked.includes(approach.id)}
                  onClick={() => toggle(approach.id)}
                  data-testid={"gen-approach-" + approach.id}
                >
                  <span className="strong">{approach.label}</span>
                  <span className="t-sm">{approach.summary}</span>
                  <span className="t-sm muted">
                    {approach.canvas} canvas, {approach.rail.join(" and ") || "no rail"}, about{" "}
                    {approach.beats} beats
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="gen__card" aria-label="examples">
            <h2 className="t-lg strong">3. Confirm the examples</h2>
            <p className="t-sm muted">
              The model drafted these. Check each against the live problem page and fix anything
              that differs.
            </p>
            {rows.map((row, index) => (
              <div className="gen__row" key={index} data-testid={"gen-example-" + String(index)}>
                {(proposed.proposal.status === "proposal" ? proposed.proposal.fields : []).map(
                  (field) => (
                    <label className="gen__field" key={field}>
                      <span className="label">{field}</span>
                      <input
                        className="input"
                        value={row.values[field] ?? ""}
                        onChange={(event) => setCell(index, field, event.target.value)}
                        data-testid={"gen-example-" + String(index) + "-" + field}
                      />
                    </label>
                  ),
                )}
                <label className="gen__field">
                  <span className="label">answer</span>
                  <input
                    className="input"
                    value={row.result}
                    onChange={(event) =>
                      setRows((now) =>
                        now.map((r, at) =>
                          at === index ? { ...r, result: event.target.value } : r,
                        ),
                      )
                    }
                    data-testid={"gen-example-" + String(index) + "-result"}
                  />
                </label>
                <button
                  type="button"
                  className="btn"
                  disabled={rows.length <= 1}
                  onClick={() => setRows((now) => now.filter((_, at) => at !== index))}
                >
                  Remove
                </button>
              </div>
            ))}
            <div>
              <button
                type="button"
                className="btn"
                disabled={rows.length >= 6}
                onClick={() =>
                  setRows((now) => [
                    ...now,
                    {
                      values: Object.fromEntries(
                        (proposed.proposal.status === "proposal"
                          ? proposed.proposal.fields
                          : []
                        ).map((f) => [f, ""]),
                      ),
                      result: "",
                    },
                  ])
                }
                data-testid="gen-add-example"
              >
                Add an example
              </button>
            </div>
            <label className="gen__check t-sm">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
                data-testid="gen-confirm-examples"
              />
              <span>I checked these against the live problem page.</span>
            </label>
          </section>

          <section className="gen__card" aria-label="run">
            <h2 className="t-lg strong">4. Run</h2>
            <label className="gen__field">
              <span className="label">register under a pattern when the gates pass</span>
              <select
                className="input input--wide"
                value={pattern}
                onChange={(event) => setPattern(event.target.value)}
                data-testid="gen-pattern"
              >
                <option value={NO_PATTERN}>Not yet, leave the folder ready</option>
                {(status?.patterns ?? []).map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <div>
              <button
                type="button"
                className="btn btn--glow"
                disabled={!runReady}
                onClick={() => start(proposed.proposal)}
                data-testid="gen-run"
              >
                Write it and run the gates
              </button>
            </div>
          </section>
        </>
      )}

      {phase.name === "running" && (
        <section className="gen__card" aria-label="progress" data-testid="gen-progress">
          <h2 className="t-lg strong">Running</h2>
          <p className="t-sm" role="status">
            {progressLine(phase.job)}
          </p>
        </section>
      )}

      {phase.name === "done" && (
        <Outcome
          job={phase.job}
          patterns={status?.patterns ?? []}
          adding={adding}
          addError={addError}
          onAdd={addToHome}
          onAgain={again}
        />
      )}
    </div>
  );
}

function Outcome({
  job,
  patterns,
  adding,
  addError,
  onAdd,
  onAgain,
}: {
  job: JobView;
  patterns: string[];
  adding: boolean;
  addError: string | null;
  onAdd: (pattern: string) => void;
  onAgain: () => void;
}) {
  const [pattern, setPattern] = useState(NO_PATTERN);
  const result = job.result;
  if (job.state === "error" || !result) {
    return (
      <section className="gen__card" aria-label="outcome" data-testid="gen-outcome">
        <h2 className="t-lg strong">The run stopped</h2>
        <p className="t-sm">{job.error ?? "No result came back."}</p>
        <div>
          <button type="button" className="btn" onClick={onAgain}>
            Start over
          </button>
        </div>
      </section>
    );
  }
  const gates = result.gates.split(", ").filter(Boolean);
  if (result.status === "failed") {
    return (
      <section className="gen__card" aria-label="outcome" data-testid="gen-outcome">
        <h2 className="t-lg strong">
          Failed after {result.attempts} {result.attempts === 1 ? "try" : "tries"}
        </h2>
        <p className="t-sm" data-testid="gen-reason">
          {result.reason}
        </p>
        {gates.length > 0 && <p className="t-sm muted">Last gate line: {gates.join(", ")}</p>}
        <p className="t-sm muted">
          Nothing was kept: the folder and its golden files were removed and the registry is
          unchanged.
        </p>
        <div>
          <button type="button" className="btn" onClick={onAgain}>
            Start over
          </button>
        </div>
      </section>
    );
  }
  return (
    <section className="gen__card" aria-label="outcome" data-testid="gen-outcome">
      <h2 className="t-lg strong">Gates passed</h2>
      <p className="t-sm">
        {result.id} passed after {result.attempts} {result.attempts === 1 ? "try" : "tries"}.{" "}
        {result.registered
          ? "It is registered, so it is on the home page."
          : "It is not on the home page: the folder is at src/demos/" +
            result.folder +
            ", and nothing lists it."}
      </p>
      {result.registered ? (
        <p className="t-sm">
          <a href="/" data-testid="gen-home-link">
            Open the home page
          </a>
        </p>
      ) : (
        <div data-testid="gen-not-on-home">
          <p className="gen__note gen__note--bad t-sm">
            A folder nothing lists cannot appear on the home page. Name the pattern this problem
            teaches and it is added here, without another run.
          </p>
          <label className="gen__field">
            <span className="label">pattern</span>
            <select
              className="input input--wide"
              value={pattern}
              onChange={(event) => setPattern(event.target.value)}
              data-testid="gen-outcome-pattern"
            >
              <option value={NO_PATTERN}>Choose the pattern it teaches</option>
              {patterns.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <div>
            <button
              type="button"
              className="btn btn--glow"
              disabled={pattern === NO_PATTERN || adding}
              onClick={() => onAdd(pattern)}
              data-testid="gen-add-home"
            >
              {adding ? "Adding it..." : "Add it to the home page"}
            </button>
          </div>
          {addError !== null && (
            <p className="gen__note gen__note--bad t-sm" role="alert" data-testid="gen-add-error">
              {addError}
            </p>
          )}
        </div>
      )}
      <div className="gen__files" data-testid="gen-gates">
        {gates.map((gate) => (
          <span className="chip" key={gate}>
            {gate}
          </span>
        ))}
      </div>
      <p className="t-sm muted">Files the model wrote:</p>
      <div className="gen__files" data-testid="gen-files">
        {result.files.map((file) => (
          <span className="chip" key={file}>
            {file}
          </span>
        ))}
      </div>
      <p className="t-sm muted">
        Read the picture and the golden diff before committing. The gates cannot judge whether it
        explains the code.
      </p>
      <div>
        <button type="button" className="btn" onClick={onAgain}>
          Start over
        </button>
      </div>
    </section>
  );
}

/** The page chrome around the screen, matching the app's own. */
export function GeneratePage() {
  return (
    <main className="shell">
      <div className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 lg:py-8">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="t-lg strong">LeetLens · generate</h1>
            <p className="t-sm muted mt-1">
              Add a problem: propose approaches, confirm the examples, write it, run the gates.
            </p>
          </div>
          <span className="chip">dev only</span>
        </header>
        <GenerateScreen />
      </div>
    </main>
  );
}
