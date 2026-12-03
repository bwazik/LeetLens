"use client";

import { useState } from "react";
import Player from "@/player/Player";
import type { Plan } from "@/lib/plan";

export interface ApproachOption {
  id: string;
  label: string;
  summary: string;
  plan: Plan;
}

/**
 * The chip row and the player.
 *
 * Every approach's plan is built on the server and handed over finished, so the
 * switch is a choice between runs that already exist: picking a chip changes
 * which plan the player plays, and the player starts that run from its first
 * step.
 */
export default function ApproachViewer({
  approaches,
  initialId,
}: {
  approaches: ApproachOption[];
  initialId: string;
}) {
  const [id, setId] = useState(initialId);
  const active = approaches.find((item) => item.id === id) ?? approaches[0];

  return (
    <>
      {approaches.length > 1 ? (
        <div className="chips" role="tablist" aria-label="Approaches">
          {approaches.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === active.id}
              className={item.id === active.id ? "chip chip--button chip--on" : "chip chip--button"}
              onClick={() => setId(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}

      <div className="visualization">
        <div className="visualization__head">
          <h2 className="visualization__title">{active.label}</h2>
          <p className="visualization__meta">{active.plan.steps.length} steps</p>
        </div>
        <p className="visualization__summary">{active.summary}</p>
        <Player key={active.id} plan={active.plan} />
      </div>
    </>
  );
}
