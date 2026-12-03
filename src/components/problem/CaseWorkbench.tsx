"use client";

import { useState } from "react";
import ApproachViewer, { type ApproachOption } from "@/app/problems/[slug]/visualization/ApproachViewer";

export interface CasePlan {
  input: string;
  output: string;
  approaches: ApproachOption[];
  initialId: string | null;
}

/**
 * The right pane and the case strip, sharing one choice.
 *
 * Picking a case plays that case's trace and starts again at step one, so the
 * picture and the numbers under it always describe the same input. A case whose
 * input the demo cannot take says so instead of showing another case's run.
 */
export function CaseWorkbench({ cases }: { cases: CasePlan[] }) {
  const [index, setIndex] = useState(0);
  const active = cases[Math.min(index, cases.length - 1)];

  return (
    <>
      <div className="work__viz">
        {active && active.approaches.length > 0 && active.initialId ? (
          <ApproachViewer
            key={index}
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

      {cases.length > 0 ? (
        <div className="work__panel">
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
                onClick={() => setIndex(position)}
              >
                Case {position + 1}
              </button>
            ))}
          </div>
          <div className="work__panel-body">
            <p className="work__panel-label">Input</p>
            <pre className="work__panel-code">{active?.input}</pre>
            <p className="work__panel-label">Output</p>
            <pre className="work__panel-code">{active?.output}</pre>
          </div>
        </div>
      ) : null}
    </>
  );
}
