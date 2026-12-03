"use client";

import { useContext, useState } from "react";
import { PickedApproachContext } from "@/components/problem/Fullscreen";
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
  runKey,
}: {
  approaches: ApproachOption[];
  initialId: string;
  /** Changes when the case changes, so the player starts that run at step one
   *  without throwing away the approach and the debug table. */
  runKey?: string | number;
}) {
  const picked = useContext(PickedApproachContext);
  // A chip click wins only until the Solutions tab picks another approach.
  const [chosen, setChosen] = useState<{ forPick: string | null; id: string } | null>(null);
  const [debug, setDebug] = useState(false);
  const missing = picked !== null && !approaches.some((item) => item.id === picked);
  const startId = picked !== null && !missing ? picked : initialId;
  const id = chosen && chosen.forPick === picked ? chosen.id : startId;
  const setId = (next: string) => setChosen({ forPick: picked, id: next });
  const active = approaches.find((item) => item.id === id) ?? approaches[0];

  if (missing) {
    return (
      <p className="work__note">
        This approach has no trace for this input yet, so nothing is drawn.
      </p>
    );
  }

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
        <Player
          key={active.id + ":" + String(runKey ?? "")}
          plan={active.plan}
          debug={debug}
          onDebugChange={setDebug}
        />
      </div>
    </>
  );
}
