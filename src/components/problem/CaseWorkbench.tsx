"use client";

import { FullscreenButton } from "@/components/problem/Fullscreen";
import { KeyboardModeButton } from "@/components/problem/KeyboardMode";
import { useRef, useState } from "react";
import ApproachViewer, {
  type ApproachOption,
} from "@/app/problems/[slug]/visualization/ApproachViewer";
import type { DemoField } from "@/lib/demo";
import type { PlanReply } from "@/lib/stored-trace";

/** Wall clock a typed case may take before its run is cut off. */
const RUN_LIMIT_MS = 3000;

export interface CasePlan {
  input: string;
  output: string;
  approaches: ApproachOption[];
  initialId: string | null;
  /** Approaches whose run threw on this case, with the reason: shown, never skipped silently. */
  failures?: { label: string; message: string }[];
  /** The demo's field values for this case, when its input parsed. */
  values: Record<string, string> | null;
}

/** One line per approach that failed on this case: its name and why, so a failure is seen. */
function FailureRows({ failures }: { failures?: { label: string; message: string }[] }) {
  if (!failures || failures.length === 0) return null;
  return (
    <>
      {failures.map((failure) => (
        <p className="work__note" role="alert" key={failure.label}>
          {failure.label}: approach failed on this input. {failure.message}
        </p>
      ))}
    </>
  );
}

interface CustomRun {
  approaches: ApproachOption[];
  initialId: string;
  noAnswer: boolean;
  /** Changes on every run, so the player restarts at step one. */
  run: number;
}

/**
 * The right pane and the case strip, sharing one choice.
 *
 * Picking a case plays that case's trace and starts again at step one, so the
 * picture and the numbers under it always describe the same input. A case whose
 * input the demo cannot take says so instead of showing another case's run.
 */
export function CaseWorkbench({
  slug,
  cases,
  fields,
}: {
  slug: string;
  cases: CasePlan[];
  /** The demo's input fields; null when the problem has no demo to run. */
  fields: DemoField[] | null;
}) {
  // One extra tab after the statement's cases: the visitor's own input.
  const customIndex = cases.length;
  const [index, setIndex] = useState(0);
  // The case card starts as LeetCode's 36px tab bar; a tab opens it, the same tab closes it.
  const [open, setOpen] = useState(false);
  function pick(position: number) {
    if (position === index && open) setOpen(false);
    else {
      setIndex(position);
      setOpen(true);
    }
  }
  // LeetCode's "+" adds a case that starts as a copy of the one on show; its x,
  // or "Reset Testcases", takes it away again. One typed case is kept.
  const [hasCustom, setHasCustom] = useState(false);
  const isCustom = fields !== null && hasCustom && index === customIndex;
  const active = isCustom ? undefined : cases[Math.min(index, cases.length - 1)];

  const [typed, setTyped] = useState<Record<string, string>>(() => {
    const seed = cases.find((item) => item.values)?.values ?? {};
    const start: Record<string, string> = {};
    for (const field of fields ?? []) start[field.name] = seed[field.name] ?? field.value;
    return start;
  });
  const [custom, setCustom] = useState<CustomRun | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const runs = useRef(0);

  function addCustom() {
    const from = cases[Math.min(index, cases.length - 1)]?.values;
    if (from) {
      const next: Record<string, string> = {};
      for (const field of fields ?? [])
        next[field.name] = from[field.name] ?? typed[field.name] ?? field.value;
      setTyped(next);
    }
    setHasCustom(true);
    setIndex(customIndex);
    setOpen(true);
  }

  function clearCustom() {
    setRunning(false);
    setHasCustom(false);
    setCustom(null);
    setError(null);
    setIndex(0);
    const seed = cases.find((item) => item.values)?.values ?? {};
    const start: Record<string, string> = {};
    for (const field of fields ?? []) start[field.name] = seed[field.name] ?? field.value;
    setTyped(start);
  }

  /**
   * Ask the stored-trace endpoint to run this input: it evaluates the
   * published demo bundle server-side (the database is the only store of
   * demo code now) and answers with every approach's plan. An answer it
   * cannot build is said on the page, with the endpoint's own sentence.
   */
  async function runCustom() {
    setRunning(true);
    setError(null);
    const controller = new AbortController();
    const stop = window.setTimeout(() => controller.abort(), RUN_LIMIT_MS);
    try {
      const response = await fetch("/api/trace", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, values: typed }),
        signal: controller.signal,
      });
      const reply = (await response.json()) as PlanReply;
      if (reply.ok) {
        runs.current += 1;
        setCustom({
          approaches: reply.approaches,
          initialId: reply.defaultId,
          noAnswer: reply.noAnswer,
          run: runs.current,
        });
      } else {
        setError(reply.error);
        // The previous run is not this input's answer, so it comes off the stage.
        setCustom(null);
      }
    } catch {
      setError(
        controller.signal.aborted
          ? "The run took longer than " +
              String(RUN_LIMIT_MS / 1000) +
              " seconds and was stopped. Try a smaller input."
          : "The run failed before it could draw anything.",
      );
      setCustom(null);
    } finally {
      window.clearTimeout(stop);
      setRunning(false);
    }
  }

  return (
    <>
      <div className="work__card work__card--top">
        <div className="work__tabs work__tabs--solo">
          <span className="work__tab work__tab--on">
            <svg
              className="work__tabicon work__tabicon--viz"
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m18 16 4-4-4-4M6 8l-4 4 4 4M14.5 4l-5 16" />
            </svg>
            Visualization
          </span>
          <span className="work__tab-actions">
            <KeyboardModeButton />
            <FullscreenButton />
          </span>
        </div>
        <div className="work__viz">
          {isCustom ? (
            custom ? (
              <ApproachViewer
                runKey={"custom-" + String(custom.run)}
                approaches={custom.approaches}
                initialId={custom.initialId}
              />
            ) : (
              <p className="work__note">
                {error
                  ? "This input was not taken, so nothing is drawn: " + error
                  : "Type your own input in the bottom panel and press Run. The reference solution runs on it and the steps appear here."}
              </p>
            )
          ) : active && active.approaches.length > 0 && active.initialId ? (
            <>
              <ApproachViewer
                runKey={index}
                approaches={active.approaches}
                initialId={active.initialId}
              />
              <FailureRows failures={active.failures} />
            </>
          ) : active?.failures && active.failures.length > 0 ? (
            <FailureRows failures={active.failures} />
          ) : (
            <p className="work__note">
              This case has no trace yet. The demo for this problem cannot run the input written in
              the statement, so nothing is drawn rather than drawing a different run.
            </p>
          )}
        </div>
      </div>

      {cases.length > 0 || fields ? (
        <div className="work__card work__panel tc">
          <div className="work__tabs work__tabs--solo">
            <button
              type="button"
              className="work__tab work__tab--on tc__tab"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              <svg
                className="work__tabicon work__tabicon--viz"
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <path d="m8 12 3 3 5-6" />
              </svg>
              Testcase
            </button>
            <button
              type="button"
              className="work__expand"
              aria-label={open ? "Hide cases" : "Show cases"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                style={{ transform: open ? undefined : "rotate(180deg)" }}
              >
                <path d="m6 15 6-6 6 6" />
              </svg>
            </button>
          </div>
          <div className="tc__body" hidden={!open}>
            <div className="tc__content">
              <div className="tc__cases" role="tablist" aria-label="Cases">
                {cases.map((item, position) => (
                  <button
                    key={item.input}
                    type="button"
                    role="tab"
                    aria-selected={position === index}
                    className={position === index ? "tc__chip tc__chip--on" : "tc__chip"}
                    onClick={() => pick(position)}
                  >
                    Case {position + 1}
                  </button>
                ))}
                {fields && hasCustom ? (
                  <span className="tc__chipwrap">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isCustom}
                      className={isCustom ? "tc__chip tc__chip--on" : "tc__chip"}
                      onClick={() => pick(customIndex)}
                    >
                      Case {customIndex + 1}
                    </button>
                    <button
                      type="button"
                      className="tc__remove"
                      aria-label={"Remove Case " + String(customIndex + 1)}
                      onClick={clearCustom}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="10"
                        height="10"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="m13.41 12 4.3-4.29a1 1 0 1 0-1.42-1.42L12 10.59 7.71 6.29a1 1 0 0 0-1.42 1.42L10.59 12l-4.3 4.29a1 1 0 0 0 0 1.42 1 1 0 0 0 1.42 0L12 13.41l4.29 4.3a1 1 0 0 0 1.42 0 1 1 0 0 0 0-1.42z" />
                      </svg>
                    </button>
                  </span>
                ) : null}
                {fields && !hasCustom ? (
                  <button
                    type="button"
                    className="tc__add"
                    aria-label="Add a case"
                    title="Add a case"
                    onClick={addCustom}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="16"
                      height="16"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M11 11V5.5a1 1 0 0 1 2 0V11h5.5a1 1 0 0 1 0 2H13v5.5a1 1 0 0 1-2 0V13H5.5a1 1 0 0 1 0-2z" />
                    </svg>
                  </button>
                ) : null}
              </div>
              {isCustom && fields ? (
                <form
                  className="tc__fields"
                  onSubmit={(event) => {
                    event.preventDefault();
                    runCustom();
                  }}
                >
                  {fields.map((field) => (
                    <label key={field.name} className="tc__field">
                      <span className="tc__label" title={field.hint}>
                        {field.label} =
                      </span>
                      <input
                        className="tc__box"
                        value={typed[field.name] ?? ""}
                        placeholder={field.placeholder}
                        spellCheck={false}
                        autoComplete="off"
                        onChange={(event) =>
                          setTyped((prev) => ({ ...prev, [field.name]: event.target.value }))
                        }
                      />
                    </label>
                  ))}
                  <div className="tc__actions">
                    <button type="submit" className="btn btn--glow" disabled={running}>
                      {running ? "Running..." : "Run"}
                    </button>
                    {error ? (
                      <p className="work__custom-error" role="alert">
                        {error}
                      </p>
                    ) : custom ? (
                      <div>
                        <p className="tc__note">Output: {custom.approaches[0].plan.result}</p>
                        {custom.noAnswer ? (
                          <p className="tc__note">
                            No valid answer under this problem&apos;s guarantee
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </form>
              ) : active?.values && fields ? (
                <div className="tc__fields">
                  {fields.map((field) => (
                    <div key={field.name} className="tc__field">
                      <span className="tc__label" title={field.hint}>
                        {field.label} =
                      </span>
                      <div className="tc__box">{active.values?.[field.name]}</div>
                    </div>
                  ))}
                  <div className="tc__field">
                    <span className="tc__label">Output =</span>
                    <div className="tc__box">{active.output}</div>
                  </div>
                </div>
              ) : (
                <div className="tc__fields">
                  <div className="tc__field">
                    <span className="tc__label">Input =</span>
                    <div className="tc__box">{active?.input}</div>
                  </div>
                  <div className="tc__field">
                    <span className="tc__label">Output =</span>
                    <div className="tc__box">{active?.output}</div>
                  </div>
                </div>
              )}
            </div>
            {hasCustom ? (
              <div className="tc__foot">
                <button type="button" className="tc__reset" onClick={clearCustom}>
                  Reset Testcases
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
