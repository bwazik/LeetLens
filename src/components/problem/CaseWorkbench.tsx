"use client";

import { FullscreenButton } from "@/components/problem/Fullscreen";
import { KeyboardModeButton, KeyboardModeContext } from "@/components/problem/KeyboardMode";
import { useEffect, useRef, useState } from "react";
import ApproachViewer, { type ApproachOption } from "@/app/problems/[slug]/visualization/ApproachViewer";
import type { DemoField } from "@/lib/demo";
import type { PlanReply } from "@/lib/plan-worker";

/** Wall clock a typed case may take before its run is cut off. */
const RUN_LIMIT_MS = 3000;

export interface CasePlan {
  input: string;
  output: string;
  approaches: ApproachOption[];
  initialId: string | null;
  /** The demo's field values for this case, when its input parsed. */
  values: Record<string, string> | null;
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
  const isCustom = fields !== null && index === customIndex;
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
  // The keyboard mode: the controls row gives way to the shortcut strip. Escape
  // leaves it, and the button says so while it is on.
  const [keys, setKeys] = useState(false);
  useEffect(() => {
    if (!keys) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setKeys(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keys]);
  const worker = useRef<Worker | null>(null);
  const runs = useRef(0);

  useEffect(() => () => worker.current?.terminate(), []);

  function runCustom() {
    worker.current?.terminate();
    setRunning(true);
    setError(null);
    const job = new Worker(new URL("../../lib/plan-worker.ts", import.meta.url));
    worker.current = job;
    const stop = window.setTimeout(() => {
      job.terminate();
      setRunning(false);
      setCustom(null);
      setError(
        "The run took longer than " + String(RUN_LIMIT_MS / 1000) + " seconds and was stopped. Try a smaller input.",
      );
    }, RUN_LIMIT_MS);
    job.onmessage = (event: MessageEvent<PlanReply>) => {
      window.clearTimeout(stop);
      job.terminate();
      setRunning(false);
      const reply = event.data;
      if (!reply.ok) {
        setError(reply.error);
        // The previous run is not this input's answer, so it comes off the stage.
        setCustom(null);
        return;
      }
      runs.current += 1;
      setCustom({ approaches: reply.approaches, initialId: reply.defaultId, noAnswer: reply.noAnswer, run: runs.current });
    };
    job.onerror = () => {
      window.clearTimeout(stop);
      job.terminate();
      setRunning(false);
      setCustom(null);
      setError("The run failed before it could draw anything.");
    };
    job.postMessage({ slug, values: typed });
  }

  return (
    <KeyboardModeContext.Provider value={{ keys, toggle: () => setKeys((v) => !v) }}>
    <>
      <div className="work__card work__card--top">
      <div className="work__tabs work__tabs--solo">
        <span className="work__tab work__tab--on">
          <svg className="work__tabicon work__tabicon--viz" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
          <ApproachViewer
            runKey={index}
            approaches={active.approaches}
            initialId={active.initialId}
          />
        ) : (
          <p className="work__note">
            This case has no trace yet. The demo for this problem cannot run the input written in
            the statement, so nothing is drawn rather than drawing a different run.
          </p>
        )}
      </div>
      </div>

      {cases.length > 0 || fields ? (
        <div className="work__card work__panel">
          <div className="work__panel-tabs" role="tablist" aria-label="Cases">
            {cases.map((item, position) => (
              <button
                key={item.input}
                type="button"
                role="tab"
                aria-selected={position === index}
                className={
                  position === index ? "work__panel-tab work__panel-tab--on" : "work__panel-tab"
                }
                onClick={() => pick(position)}
              >
                Case {position + 1}
              </button>
            ))}
            {fields ? (
              <button
                type="button"
                role="tab"
                aria-selected={isCustom}
                className={isCustom ? "work__panel-tab work__panel-tab--on" : "work__panel-tab"}
                onClick={() => pick(customIndex)}
              >
                + Custom
              </button>
            ) : null}
            <button
              type="button"
              className="work__expand work__expand--end"
              aria-label={open ? "Hide cases" : "Show cases"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: open ? "rotate(180deg)" : undefined }}>
                <path d="m6 15 6-6 6 6" />
              </svg>
            </button>
          </div>
          <div className="work__panel-body" hidden={!open}>
          {isCustom && fields ? (
            <form
              className="work__custom"
              onSubmit={(event) => {
                event.preventDefault();
                runCustom();
              }}
            >
              {fields.map((field) => (
                <label key={field.name} className="work__custom-field">
                  <span className="work__panel-label">
                    {field.label}
                    {field.hint ? " (" + field.hint + ")" : ""}
                  </span>
                  <input
                    className="input"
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
              <div className="work__custom-actions">
                <button type="submit" className="btn btn--glow" disabled={running}>
                  {running ? "Running..." : "Run"}
                </button>
                {error ? (
                  <p className="work__custom-error" role="alert">
                    {error}
                  </p>
                ) : custom ? (
                  <div>
                    <p className="work__panel-label">Output: {custom.approaches[0].plan.result}</p>
                    {custom.noAnswer ? (
                      <p className="work__panel-label">
                        No valid answer under this problem&apos;s guarantee
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </form>
          ) : (
            <>
            <p className="work__panel-label">Input</p>
            <pre className="work__panel-code">{active?.input}</pre>
            <p className="work__panel-label">Output</p>
            <pre className="work__panel-code">{active?.output}</pre>
            </>
          )}
          </div>
        </div>
      ) : null}
    </>
    </KeyboardModeContext.Provider>
  );
}
