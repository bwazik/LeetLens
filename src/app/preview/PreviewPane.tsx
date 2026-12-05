"use client";

import { Fragment } from "react";
import { ViewSpecRenderer } from "@/components/ViewSpecRenderer";
import type { Plan, ViewSpec } from "@/lib/plan";

/**
 * The player's own layout, without the controls.
 *
 * A screenshot has no one to press play, so the step is fixed by the address
 * instead. Everything inside the panes is the site's: the same ViewSpecRenderer,
 * the same view components, the same classes.
 */
export default function PreviewPane({ plan, step }: { plan: Plan; step: number }) {
  const byId = new Map(plan.views.map((view) => [view.id, view]));
  const canvas = plan.layout
    ? byId.get(plan.layout.canvas)
    : (plan.views.find((view) => view.kind === "array") ?? plan.views[0]);
  const panels: ViewSpec[][] = plan.layout
    ? (plan.layout.panels ?? []).slice(0, 2).map((panel) =>
        panel.views
          .map((id) => byId.get(id))
          .filter((view): view is ViewSpec => view !== undefined),
      )
    : [plan.views.filter((view) => view !== canvas)];

  // A step where every view has a value: a watched array can be undefined before
  // the code creates it, and nothing draws that step.
  const sources = plan.views.map((view) => view.source);
  let index = Math.min(Math.max(step, 0), Math.max(0, plan.steps.length - 1));
  for (let at = index; at >= 0; at -= 1) {
    const row = plan.steps[at];
    if (row && sources.every((source) => row.vars[source] !== undefined)) {
      index = at;
      break;
    }
  }

  const current = plan.steps[index];
  if (!current) return <p className="work__note">This plan has no steps.</p>;

  const draw = (view: ViewSpec) =>
    current.vars[view.source] === undefined ? null : (
      <ViewSpecRenderer key={view.id} view={view} step={current} instant />
    );

  return (
    <section className="player flex flex-col gap-5">
      <header className="player__head flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="t-sm mono muted mt-1 break-words">
            {plan.quote === false ? (
              <>
                {plan.input} &#8594; {plan.result}
              </>
            ) : (
              <>
                &quot;{plan.input}&quot; &#8594; &quot;{plan.result}&quot;
              </>
            )}
          </p>
        </div>
        <div className="player__head-end">
          <div className="counter">
            {index + 1}
            <span className="counter__total"> / {plan.steps.length}</span>
          </div>
        </div>
      </header>
      <div className="player__main">
        {canvas ? <div className="canvas">{draw(canvas)}</div> : null}
        {panels.length > 0 ? (
          <div className="rail">
            {panels.map((panel, panelIndex) => (
              <Fragment key={panelIndex}>
                {panelIndex === 1 ? <div className="rail__divider" /> : null}
                <div className="rail__panel">{panel.map(draw)}</div>
              </Fragment>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
