"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { changedSources, type Plan, type ViewSpec } from "../lib/plan";
import { ViewSpecRenderer } from "../components/ViewSpecRenderer";
import { EmptyState } from "../components/states/EmptyState";
import { Controls } from "./Controls";
import { ListingPanel } from "../components/ListingPanel";

/** Values inside a note get a quiet highlight; the words stay readable. */
function emphasize(note: string) {
  const parts = note.split(/("[^"]*"|\b\d+\b)/g);
  return parts.map((part, index) =>
    part && /^("[^"]*"|\d+)$/.test(part) ? (
      <code key={index} className="note-bar__value">
        {part}
      </code>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}

/**
 * The shell. It knows about steps, views and the layout rule, not about any
 * problem.
 *
 * Layout: one primary canvas (what the code is walking over) and a list of at
 * most two auxiliary panels. Both come from the plan; a view the plan does not
 * place is not drawn at all.
 */
export interface PlayerProps {
  plan: Plan;
  /** The listing's scratch edit, held above the player so a rebuild keeps it. */
  listing?: { draft: string[] | null; onDraft: (lines: string[] | null) => void };
}

export default function Player({ plan, listing }: PlayerProps) {
  const total = plan.steps.length;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(800);
  /** Step a multi-step jump landed on: render it without animation. */
  const [snapAt, setSnapAt] = useState<number | null>(null);

  const safeIndex = Math.min(index, Math.max(0, total - 1));
  const step = total > 0 ? plan.steps[safeIndex] : undefined;
  const prev = safeIndex > 0 ? plan.steps[safeIndex - 1] : undefined;
  const instant = snapAt === safeIndex;

  const changed = useMemo(
    () => (step ? changedSources(prev, step, plan.views) : []),
    [prev, step, plan.views],
  );

  const jump = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(total - 1, next));
      setSnapAt(Math.abs(clamped - safeIndex) > 1 ? clamped : null);
      setIndex(clamped);
      setPlaying(false);
    },
    [safeIndex, total],
  );

  const reset = useCallback(() => {
    setIndex(0);
    setPlaying(false);
    setSnapAt(null);
  }, []);

  const atEnd = safeIndex >= total - 1;
  const isPlaying = playing && !atEnd;

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      setPlaying(false);
      return;
    }
    if (atEnd) {
      setIndex(0);
      setSnapAt(null);
    }
    setPlaying(true);
  }, [atEnd, isPlaying]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(() => setIndex((i) => Math.min(total - 1, i + 1)), speed);
    return () => window.clearTimeout(timer);
  }, [isPlaying, safeIndex, speed, total]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const el = event.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "TEXTAREA")) {
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        jump(safeIndex + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        jump(safeIndex - 1);
      } else if (event.key === " ") {
        event.preventDefault();
        togglePlay();
      } else if (event.key === "Home") {
        event.preventDefault();
        jump(0);
      } else if (event.key === "End") {
        event.preventDefault();
        jump(total - 1);
      } else if (event.key === "r" || event.key === "R") {
        event.preventDefault();
        reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [jump, reset, safeIndex, togglePlay, total]);

  if (!step) {
    return (
      <EmptyState
        title="This plan has no steps"
        body="A plan is a code array plus the steps the recorder measured. An empty step list usually means the demo ran without calling rec.step, so there is nothing to draw yet."
      />
    );
  }

  const byId = new Map(plan.views.map((view) => [view.id, view]));
  const canvasView = plan.layout
    ? byId.get(plan.layout.canvas)
    : (plan.views.find((view) => view.kind === "array") ?? plan.views[0]);
  const railPanels: ViewSpec[][] = plan.layout
    ? (plan.layout.panels ?? [])
        .slice(0, 2)
        .map((panel) =>
          panel.views
            .map((id) => byId.get(id))
            .filter((view): view is ViewSpec => view !== undefined),
        )
    : [plan.views.filter((view) => view !== canvasView)];

  const draw = (view: ViewSpec) => {
    const order = changed.indexOf(view.source);
    return (
      <ViewSpecRenderer
        key={view.id}
        view={view}
        step={step}
        instant={instant}
        delay={order < 0 ? 0 : order * 0.08}
        pulseToken={order < 0 ? 0 : safeIndex + 1}
      />
    );
  };

  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="t-lg strong">{plan.title}</h2>
          <p className="t-sm mono muted mt-1 break-words" data-testid="plan-meta">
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
        <div className="counter" data-testid="counter">
          {safeIndex + 1}
          <span className="counter__total"> / {total}</span>
        </div>
      </header>

      {canvasView ? (
        <div className="canvas" data-testid="canvas">
          {draw(canvasView)}
          {plan.legend && plan.legend.length > 0 ? (
            <div className="legend">
              <span className="label">{plan.legendLabel ?? "tokens"}</span>
              {plan.legend.map((entry) => (
                <span key={entry.tone} className="legend__item">
                  <span className={"legend__dot legend__dot--" + entry.tone} />
                  {entry.label}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {railPanels.length > 0 ? (
        <div className="rail" data-testid="rail">
          {railPanels.map((panel, panelIndex) => (
            <div className="rail__panel" key={panelIndex}>
              {panel.map(draw)}
            </div>
          ))}
        </div>
      ) : null}

      {plan.views.length === 0 ? (
        <p className="t-sm muted">This plan declares no views, so there is nothing to draw.</p>
      ) : null}

      <div className="note-bar" data-testid="note">
        <span className="chip">{step.marker}</span>
        <span>{emphasize(step.note)}</span>
      </div>

      <Controls
        index={safeIndex}
        total={total}
        playing={isPlaying}
        speed={speed}
        onJump={jump}
        onTogglePlay={togglePlay}
        onSpeed={setSpeed}
        onReset={reset}
      />

      <ListingPanel
        plan={plan}
        step={step}
        draft={listing ? listing.draft : undefined}
        onDraft={listing ? listing.onDraft : undefined}
      />
    </section>
  );
}
