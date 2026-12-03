import { motion } from "motion/react";
import { useMotionConfig } from "../../lib/motion";

export interface HeapViewProps {
  viewId: string;
  label: string;
  hint?: string;
  /** The heap's backing array, in index order. */
  values: number[];
  /** How many of those cells are in the heap. The rest are drawn as gone. */
  size: number;
  /** One per cell: "compare" for the two cells a swap touched, "root" for index 0. */
  states?: string[];
  instant?: boolean;
  delay?: number;
}

const CELL_W = 56;
const CELL_H = 48;
const GAP = 32;
const STEP = CELL_W + GAP;
const TOP = 66;

/**
 * A heap, drawn as its array and its tree at the same time.
 *
 * A heap is one structure with two faces, so the picture has both: the cells in
 * a row with their indices underneath, and an arc from every cell up to each
 * child at 2i+1 and 2i+2. The root carries the accent because the root is the
 * answer, and the two cells a swap touched are lit while the values trade places.
 */
export function HeapView({
  viewId,
  label,
  hint,
  values,
  size,
  states = [],
  instant,
  delay = 0,
}: HeapViewProps) {
  const { spring } = useMotionConfig(instant, delay);
  const count = Math.max(values.length, size);
  const width = Math.max(count * STEP - GAP, 0);
  const height = TOP + CELL_H + 26;
  const top = TOP;

  const level = (index: number): number => Math.floor(Math.log2(index + 1));
  // The root always carries the accent, because the root is the answer; a cell a
  // repair touched overrides it for that beat.
  // The root is marked by a tag that no beat can take away; the accent is kept for
  // the cells a repair touched, so the two never compete for the same reading.
  const stateOf = (index: number): string => {
    const state = states[index];
    return state && state.length > 0 ? state : "";
  };

  const arcs: Array<{ from: number; to: number; d: string; side: "left" | "right" }> = [];
  for (let parent = 0; parent < size; parent += 1) {
    for (const [offset, side] of [
      [1, "left"],
      [2, "right"],
    ] as const) {
      const child = 2 * parent + offset;
      if (child >= size) continue;
      const x1 = parent * STEP + CELL_W / 2;
      const x2 = child * STEP + CELL_W / 2;
      const bend = top - 12 - level(child) * 14;
      arcs.push({
        from: parent,
        to: child,
        side,
        d:
          "M " +
          String(x1) +
          " " +
          String(top) +
          " C " +
          String(x1) +
          " " +
          String(bend) +
          ", " +
          String(x2) +
          " " +
          String(bend) +
          ", " +
          String(x2) +
          " " +
          String(top - 2),
      });
    }
  }

  return (
    <div className="min-w-0">
      <div className="region__head mb-3">
        <span className="label">{label}</span>
        {hint ? <span className="hint">{hint}</span> : null}
      </div>
      <div className="heap" data-testid={"heap-" + viewId} style={{ width, height }}>
        <svg className="heap__arcs" width={width} height={height} aria-hidden="true">
          {arcs.map((arc) => (
            <g key={String(arc.to)}>
              <path
                className="heap__arc"
                data-testid={"heap-arc-" + String(arc.to)}
                data-from={String(arc.from)}
                d={arc.d}
              />
              {arc.from === 0 ? (
                <text
                  className="heap__arc-label"
                  x={(0 * STEP + CELL_W / 2 + arc.to * STEP + CELL_W / 2) / 2}
                  y={top - 22}
                  textAnchor="middle"
                >
                  {arc.side === "left" ? "2i+1" : "2i+2"}
                </text>
              ) : null}
            </g>
          ))}
        </svg>
        {Array.from({ length: count }, (_, index) => {
          const live = index < size;
          const state = live ? stateOf(index) : "gone";
          return (
            <motion.div
              key={"cell-" + String(index)}
              layout
              transition={spring}
              className={
                "heap__cell" +
                (state === "gone" ? " heap__cell--gone" : "") +
                (index === 0 && live ? " heap__cell--root" : "") +
                (state === "compare" ? " heap__cell--compare" : "")
              }
              data-testid={"heap-cell-" + String(index)}
              data-state={state}
              data-root={index === 0 && live ? "true" : "false"}
              style={{ left: index * STEP, top, width: CELL_W, height: CELL_H }}
            >
              <span className="heap__value">{live ? String(values[index]) : ""}</span>
              <span className="heap__index">{index}</span>
            </motion.div>
          );
        })}
        {size > 0 ? (
          <span
            className="heap__root-tag"
            data-testid={"heap-root-" + viewId}
            style={{ top: top - 18 }}
          >
            root
          </span>
        ) : null}
        {size === 0 ? <div className="heap__empty">empty</div> : null}
      </div>
    </div>
  );
}
