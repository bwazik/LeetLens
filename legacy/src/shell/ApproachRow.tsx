import type { ApproachSpec } from "../lib/demo";

export interface ApproachRowProps {
  approaches: ApproachSpec[];
  /** Id of the approach the drawing below is showing. */
  selected: string;
  /** Steps in the run that is on screen, so the sentence matches what you see. */
  steps: number;
  onSelect: (id: string) => void;
}

/**
 * The approach chips, drawn only when a problem has more than one way to solve it.
 *
 * The selected chip is filled, and the line under it says in plain words what
 * that approach does and what it costs, plus how many beats this input takes.
 * Switching restarts at step one, so the count in that line is the new run's.
 */
export function ApproachRow({ approaches, selected, steps, onSelect }: ApproachRowProps) {
  const current = approaches.find((approach) => approach.id === selected) ?? approaches[0];
  return (
    <div className="approach" data-testid="approach-bar">
      <div className="approach__chips">
        <span className="label">approach</span>
        {approaches.map((approach) => (
          <button
            key={approach.id}
            type="button"
            className={approach.id === current.id ? "chip chip-btn chip--on" : "chip chip-btn"}
            aria-pressed={approach.id === current.id}
            onClick={() => onSelect(approach.id)}
            data-testid={"approach-" + approach.id}
          >
            {approach.label}
          </button>
        ))}
      </div>
      <p className="approach__summary" data-testid="approach-summary">
        <span className="strong">{current.label}</span>
        {" · "}
        {steps} steps. {current.summary}
      </p>
    </div>
  );
}
