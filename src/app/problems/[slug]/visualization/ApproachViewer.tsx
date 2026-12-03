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
  const [debug, setDebug] = useState(false);
  const missing = picked !== null && !approaches.some((item) => item.id === picked);
  // The Solutions list in the left panel is the only place an approach is chosen.
  const id = picked !== null && !missing ? picked : initialId;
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
