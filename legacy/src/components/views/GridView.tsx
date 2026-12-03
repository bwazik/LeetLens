import { motion } from "motion/react";
import { useMotionConfig } from "../../lib/motion";

export interface GridCellSpec {
  /** The cell's own value: "1" is land, "0" is water. */
  value: string;
  /** "water" | "land" | "flooded" | "current", or "" for plain. */
  status: string;
}

export interface GridViewProps {
  viewId: string;
  label: string;
  hint?: string;
  /** How many columns; the rows follow from the number of cells. */
  columns: number;
  cells: GridCellSpec[];
  /** Cells trading with each other this step, as `[from, to]` cell indices. One
   *  thin arc per pair, arrowed at the cell the value lands in, so a four-way
   *  swap reads as an exchange rather than four values repainting at once. */
  pairs?: Array<[number, number]>;
  instant?: boolean;
  delay?: number;
}

const CELL = 58;
const GAP = 8;
/** Height of the ruler row, set inline on the rulers so the arcs can find the
 *  cells without measuring anything in the browser. */
const RULER = 16;
/** How far an arc bows out from the straight line between the two cells. */
const BOW = 30;

/** Centre of a cell, in the grid's own coordinates. */
function centre(index: number, columns: number): { x: number; y: number } {
  const r = Math.floor(index / columns);
  const c = index % columns;
  return {
    x: (c + 1) * (CELL + GAP) + CELL / 2,
    y: RULER + GAP + r * (CELL + GAP) + CELL / 2,
  };
}

/** The path of one arc: cell edge to cell edge, bowing away from the ring's middle. */
function arcPath(
  from: number,
  to: number,
  columns: number,
  middle: { x: number; y: number },
): string {
  const a = centre(from, columns);
  const b = centre(to, columns);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const trim = Math.min(CELL / 2 + 2, len * 0.28);
  const ux = dx / len;
  const uy = dy / len;
  const x1 = a.x + ux * trim;
  const y1 = a.y + uy * trim;
  const x2 = b.x - ux * trim;
  const y2 = b.y - uy * trim;
  // The two normals; take the one that bows away from the middle of the cells
  // that are trading, so a ring's arcs open outwards and never cross its middle.
  let nx = -uy;
  let ny = ux;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  if (nx * (mx - middle.x) + ny * (my - middle.y) < 0) {
    nx = -nx;
    ny = -ny;
  }
  const bow = Math.min(BOW, Math.max(6, len * 0.16));
  const cx = mx + nx * bow;
  const cy = my + ny * bow;
  return (
    "M " +
    x1.toFixed(1) +
    " " +
    y1.toFixed(1) +
    " Q " +
    cx.toFixed(1) +
    " " +
    cy.toFixed(1) +
    " " +
    x2.toFixed(1) +
    " " +
    y2.toFixed(1)
  );
}

/**
 * A grid, drawn as rows and columns with a ruler on both sides.
 *
 * Land and water have to be unmistakable at a glance, so they are not two tints
 * of the same square: land is a filled, bordered cell with its digit in full
 * contrast, water is an empty dashed square with a faded digit. The flood fills
 * a cell in, so an island reads as a shape the flood has covered.
 */
export function GridView({
  viewId,
  label,
  hint,
  columns,
  cells,
  pairs = [],
  instant,
  delay = 0,
}: GridViewProps) {
  const { spring } = useMotionConfig(instant, delay);
  const cols = Math.max(0, Math.round(columns));
  const rows = cols > 0 ? Math.ceil(cells.length / cols) : 0;

  const head = (
    <div className="region__head mb-3">
      <span className="label">{label}</span>
      {hint ? <span className="hint">{hint}</span> : null}
    </div>
  );

  if (rows === 0) {
    return (
      <div className="min-w-0">
        {head}
        <div className="grid-empty">empty grid</div>
      </div>
    );
  }

  const tracks = "repeat(" + String(cols + 1) + ", " + String(CELL) + "px)";
  const width = (cols + 1) * CELL + cols * GAP;
  const height = RULER + GAP + rows * CELL + (rows - 1) * GAP;

  // The middle of the cells trading this step: the arcs bow away from it.
  const trading = pairs.flatMap(([from, to]) => [from, to]);
  const middle =
    trading.length === 0
      ? { x: width / 2, y: height / 2 }
      : trading.reduce(
          (sum, index) => {
            const at = centre(index, cols);
            return { x: sum.x + at.x / trading.length, y: sum.y + at.y / trading.length };
          },
          { x: 0, y: 0 },
        );
  const arrow = "grid-arrow-" + viewId;

  return (
    <div className="min-w-0">
      {head}
      <div className="grid-wrap">
        <div
          className="grid-view"
          style={{ gridTemplateColumns: tracks, gap: String(GAP) + "px" }}
          data-testid={"grid-" + viewId}
          role="img"
          aria-label={label + " grid"}
        >
          <span
            className="grid-corner"
            aria-hidden="true"
            style={{ height: String(RULER) + "px" }}
          />
          {Array.from({ length: cols }, (_, c) => (
            <span
              key={"c" + String(c)}
              className="grid-ruler"
              aria-hidden="true"
              style={{ height: String(RULER) + "px", lineHeight: String(RULER) + "px" }}
            >
              {c}
            </span>
          ))}
          {Array.from({ length: rows }, (_, r) => (
            <Row key={"r" + String(r)} row={r} cols={cols} cells={cells} spring={spring} />
          ))}
          {pairs.length > 0 ? (
            <svg
              className="grid-arcs"
              width={width}
              height={height}
              viewBox={"0 0 " + String(width) + " " + String(height)}
              data-testid={"grid-arcs-" + viewId}
              aria-hidden="true"
            >
              <defs>
                <marker
                  id={arrow}
                  markerWidth="7"
                  markerHeight="7"
                  refX="6"
                  refY="3"
                  orient="auto"
                  markerUnits="userSpaceOnUse"
                >
                  <path className="grid-arc__head" d="M 0 0 L 6 3 L 0 6 z" />
                </marker>
              </defs>
              {pairs.map(([from, to]) => (
                <path
                  key={String(from) + ">" + String(to)}
                  className="grid-arc"
                  d={arcPath(from, to, cols, middle)}
                  markerEnd={"url(#" + arrow + ")"}
                  data-testid={"grid-arc-" + String(from) + "-" + String(to)}
                />
              ))}
            </svg>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Row({
  row,
  cols,
  cells,
  spring,
}: {
  row: number;
  cols: number;
  cells: GridCellSpec[];
  spring: ReturnType<typeof useMotionConfig>["spring"];
}) {
  return (
    <>
      <span className="grid-ruler" aria-hidden="true">
        {row}
      </span>
      {Array.from({ length: cols }, (_, c) => {
        const index = row * cols + c;
        const cell = cells[index] ?? { value: "", status: "" };
        const status = cell.status || (cell.value === "1" ? "land" : "water");
        return (
          <motion.div
            key={String(row) + "-" + String(c)}
            layout
            transition={spring}
            className={"grid-cell grid-cell--" + status}
            data-testid={"grid-cell-" + String(row) + "-" + String(c)}
            data-status={status}
          >
            {cell.value}
          </motion.div>
        );
      })}
    </>
  );
}
