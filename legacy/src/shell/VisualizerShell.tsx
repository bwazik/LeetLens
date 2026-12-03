import { useState } from "react";
import Player from "../player/Player";
import { InputBar } from "../components/InputBar";
import { useLivePlan } from "../lib/use-live-plan";
import { showsApproachRow, type DemoSpec } from "../lib/demo";
import { LoadingState } from "../components/states/LoadingState";
import { requestPlan } from "./plan-source";
import { PROBLEMS } from "../demos";
import { ApproachRow } from "./ApproachRow";

/** The problems on the page. Each one is a folder; the shell knows nothing else. */
const DEMOS: DemoSpec[] = PROBLEMS;

function ProblemSurface({ spec }: { spec: DemoSpec }) {
  const live = useLivePlan(spec, requestPlan);
  const plan = live.plan;
  const committed = plan ? (plan.display ? plan.display.code : plan.code) : [];
  /**
   * A scratch edit, keyed by the listing it was typed over. A rebuild that
   * changes the listing drops the edit instead of re-attaching it to lines it
   * was never about, so the panel can never show an edit of a listing that is
   * no longer on screen.
   */
  const key = committed.join("\n");
  const [edit, setEdit] = useState<{ key: string; lines: string[] | null }>({ key, lines: null });
  const draft = edit.key === key ? edit.lines : null;
  return (
    <>
      <InputBar
        fields={spec.fields}
        values={live.values}
        onChange={live.setValue}
        onReset={live.reset}
        error={live.error}
        pending={live.pending}
      />
      {/* The run is measured off this thread, so there is a real first frame
          with no plan in it: one worker round trip. */}
      {plan === null ? (
        <LoadingState />
      ) : (
        <>
          {showsApproachRow(spec) ? (
            <ApproachRow
              approaches={spec.approaches}
              selected={live.approachId}
              steps={plan.steps.length}
              onSelect={live.setApproach}
            />
          ) : null}
          {/* Keyed by revision: a new trace, or another approach, starts at step
              one with fresh controls and nothing playing. */}
          <Player
            key={live.revision}
            plan={plan}
            listing={{ draft, onDraft: (lines) => setEdit({ key, lines }) }}
          />
        </>
      )}
    </>
  );
}

export default function VisualizerShell() {
  const [active, setActive] = useState(DEMOS[0].id);
  const current = DEMOS.find((demo) => demo.id === active) ?? DEMOS[0];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="label">problem</span>
        {DEMOS.map((demo) => (
          <button
            key={demo.id}
            type="button"
            className={demo.id === current.id ? "chip chip-btn chip--on" : "chip chip-btn"}
            aria-pressed={demo.id === current.id}
            onClick={() => setActive(demo.id)}
            data-testid={"demo-" + demo.id}
          >
            {demo.label}
          </button>
        ))}
      </div>
      {/* Remount per problem so its input values, approach and last good plan
          start fresh. */}
      <ProblemSurface key={current.id} spec={current} />
    </div>
  );
}
