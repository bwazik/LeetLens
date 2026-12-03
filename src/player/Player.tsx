"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { changedSources, type Plan, type ViewSpec } from "../lib/plan";
import { ViewSpecRenderer } from "../components/ViewSpecRenderer";
import { EmptyState } from "../components/states/EmptyState";
import { Controls } from "./Controls";
import { renderValue } from "../lib/trace/values";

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
}

export default function Player({ plan }: PlayerProps) {
  const total = plan.steps.length;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(800);
  /** Step a multi-step jump landed on: render it without animation. */
  const [snapAt, setSnapAt] = useState<number | null>(null);
  const [debug, setDebug] = useState(false);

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

  // The variables a reader can follow: everything the tracer recorded except the helper
  // arrays that only drive a drawing (tones, states, child indexes, edge lists) and
  // pointer copies of a variable that is already a column. A variable that is
  // undefined at every step has nothing to say. Columns are named by their view's
  // label, or by the pointer's name for a pointer index, and two columns that end up
  // with the same name keep their variable name in brackets.
  const recorded = Object.keys(plan.steps[0]?.vars ?? {});
  const helpers = new Set<string>();
  const pointerName = new Map<string, string>();
  for (const view of plan.views as Array<Record<string, unknown>>) {
    for (const [key, value] of Object.entries(view)) {
      if (key.endsWith("Source") && key !== "source" && typeof value === "string") helpers.add(value);
    }
    const pointers = (view.pointers ?? []) as Array<{ name: string; indexSource: string }>;
    for (const pointer of pointers) {
      pointerName.set(pointer.indexSource, pointer.name);
      if (pointer.name !== pointer.indexSource && recorded.includes(pointer.name)) {
        helpers.add(pointer.indexSource);
      }
    }
  }
  const primary = new Set(plan.views.map((view) => view.source));
  const names = recorded.filter(
    (name) =>
      (!helpers.has(name) || primary.has(name)) &&
      plan.steps.some((row) => row.vars[name] && row.vars[name].t !== "undef"),
  );
  const baseLabel = (source: string) =>
    plan.views.find((view) => view.source === source)?.label ?? pointerName.get(source) ?? source;
  const labelCount = new Map<string, number>();
  for (const name of names) labelCount.set(baseLabel(name), (labelCount.get(baseLabel(name)) ?? 0) + 1);
  const labelOf = (source: string) =>
    (labelCount.get(baseLabel(source)) ?? 0) > 1 && baseLabel(source) !== source
      ? baseLabel(source) + " (" + source + ")"
      : baseLabel(source);

  return (
    <section className="player flex flex-col gap-5">
      <header className="player__head flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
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
        <div className="player__head-end">
          <button
            type="button"
            className={debug ? "player__debug player__debug--on" : "player__debug"}
            aria-pressed={debug}
            onClick={() => setDebug((v) => !v)}
            title="Show every variable after each step"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 2l1.9 1.9M16 2l-1.9 1.9M9 7.1V6a3 3 0 0 1 6 0v1.1M12 20a6 6 0 0 1-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3a6 6 0 0 1-6 6zM12 20v-9M6.5 13H2M17.5 13H22M6 19l-2.5 2M18 19l2.5 2" />
            </svg>
            Debug
          </button>
          <div className="counter" data-testid="counter">
            {safeIndex + 1}
            <span className="counter__total"> / {total}</span>
          </div>
        </div>
      </header>

      <div className="player__main">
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
      </div>

      {debug ? (
        <div className="debug" data-testid="debug">
          <table className="debug__table">
            <thead>
              <tr>
                <th>step</th>
                {names.map((name) => (
                  <th key={name}>{labelOf(name)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {plan.steps.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  className={rowIndex === safeIndex ? "debug__row debug__row--now" : "debug__row"}
                  ref={(el) => {
                    if (el && rowIndex === safeIndex) el.scrollIntoView({ block: "nearest" });
                  }}
                  onClick={() => jump(rowIndex)}
                >
                  <td>{rowIndex + 1}</td>
                  {names.map((name) => {
                    const value = row.vars[name];
                    const text = value && value.t !== "undef" ? renderValue(value) : "";
                    const before = rowIndex > 0 ? plan.steps[rowIndex - 1].vars[name] : undefined;
                    const moved = rowIndex > 0 && JSON.stringify(before) !== JSON.stringify(value);
                    return (
                      <td key={name} className={moved ? "debug__cell debug__cell--moved" : "debug__cell"} title={text}>
                        {text}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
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
    </section>
  );
}
