const SPEEDS = [
  { label: "0.5x", ms: 1600 },
  { label: "1x", ms: 800 },
  { label: "2x", ms: 400 },
  { label: "4x", ms: 200 },
];

export interface ControlsProps {
  index: number;
  total: number;
  playing: boolean;
  speed: number;
  onJump: (next: number) => void;
  onTogglePlay: () => void;
  onSpeed: (ms: number) => void;
  onReset: () => void;
}

export function Controls({
  index,
  total,
  playing,
  speed,
  onJump,
  onTogglePlay,
  onSpeed,
  onReset,
}: ControlsProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="btn btn--glow"
          onClick={() => onJump(index + 1)}
          disabled={index >= total - 1}
        >
          Next
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => onJump(index - 1)}
          disabled={index === 0}
        >
          Previous
        </button>
        <button type="button" className="btn" onClick={onTogglePlay}>
          {playing ? "Pause" : "Auto-play"}
        </button>
        <button type="button" className="btn" onClick={onReset}>
          Reset
        </button>

        <label className="ml-auto flex items-center gap-2">
          <span className="t-xs muted">speed</span>
          <select
            className="btn"
            value={speed}
            onChange={(event) => onSpeed(Number(event.target.value))}
            aria-label="Playback speed"
          >
            {SPEEDS.map((option) => (
              <option key={option.ms} value={option.ms}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="flex items-center gap-3">
        <span className="t-xs muted mono whitespace-nowrap">step</span>
        <input
          className="scrub"
          type="range"
          min={0}
          max={Math.max(0, total - 1)}
          value={index}
          aria-label="Step"
          data-testid="scrub"
          onChange={(event) => onJump(Number(event.target.value))}
        />
      </label>

      <p className="t-xs faint">
        <span className="kbd">&#8592;</span> <span className="kbd">&#8594;</span> step &nbsp;
        <span className="kbd">space</span> play &nbsp; <span className="kbd">home</span>{" "}
        <span className="kbd">end</span> jump &nbsp; <span className="kbd">r</span> reset
      </p>
    </div>
  );
}
