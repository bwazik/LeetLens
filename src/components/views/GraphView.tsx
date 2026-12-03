import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useMotionConfig } from "../../lib/motion";

export interface GraphNodeSpec {
  /** Stable id: the node's index in the plan's flat arrays, "c" + index. */
  id: string;
  label: string;
  /** Which column the node sits in: one right of everything it waits on. */
  column: number;
  /** Remaining in-degree, drawn as a badge. Negative hides it. */
  degree: number;
  /** "unvisited" | "frontier" | "current" | "drained" | "blocked", or "" for plain. */
  status: string;
}

export interface GraphEdgeSpec {
  from: string;
  to: string;
}

export interface GraphViewProps {
  viewId: string;
  label: string;
  hint?: string;
  nodes: GraphNodeSpec[];
  /** Only the edges still in play: a used-up edge is simply not passed in. */
  edges: GraphEdgeSpec[];
  instant?: boolean;
  delay?: number;
}

const NODE = 44;
const COL = 138;
const ROW = 84;
const R = NODE / 2;

interface Point {
  x: number;
  y: number;
}

interface Placement {
  at: Point[];
  width: number;
  height: number;
}

/**
 * Positions every node once, from the columns the plan measured: x is the
 * column, y is the node's place in that column, and a short column is centred
 * against the tallest one. Columns come from the graph's dependencies, which do
 * not change during a run, so a node never moves as steps play.
 */
function place(nodes: GraphNodeSpec[]): Placement {
  const columns: number[][] = [];
  let widest = 1;
  nodes.forEach((node, index) => {
    const column = Math.max(0, Math.round(node.column));
    while (columns.length <= column) columns.push([]);
    columns[column].push(index);
  });
  for (const rows of columns) widest = Math.max(widest, rows.length);

  const at = nodes.map(() => ({ x: 0, y: 0 }));
  columns.forEach((rows, column) => {
    const offset = ((widest - rows.length) / 2) * ROW;
    rows.forEach((index, row) => {
      at[index] = { x: column * COL + R, y: offset + row * ROW + R };
    });
  });

  return { at, width: Math.max(1, columns.length) * COL, height: widest * ROW };
}

/**
 * The curve for one arrow. Two nodes in the same column bend out to the side
 * that keeps the pair from crossing - down the right, up the left - so a cycle
 * between two neighbours reads as a loop rather than a tangle. An arrow that
 * points backwards goes over the top.
 */
function pathOf(a: Point, b: Point): string {
  const sameColumn = Math.abs(a.x - b.x) < 1;
  if (sameColumn) {
    const side = b.y >= a.y ? 1 : -1;
    const bulge = 54;
    const x1 = a.x + side * R;
    const y1 = a.y + side * 8;
    const x2 = b.x + side * R;
    const y2 = b.y - side * 8;
    return (
      "M " +
      String(x1) +
      " " +
      String(y1) +
      " C " +
      String(x1 + side * bulge) +
      " " +
      String(y1 + side * 12) +
      ", " +
      String(x2 + side * bulge) +
      " " +
      String(y2 - side * 12) +
      ", " +
      String(x2) +
      " " +
      String(y2)
    );
  }
  if (b.x > a.x) {
    const x1 = a.x + R;
    const x2 = b.x - R;
    const bend = Math.max(26, (x2 - x1) / 2);
    return (
      "M " +
      String(x1) +
      " " +
      String(a.y) +
      " C " +
      String(x1 + bend) +
      " " +
      String(a.y) +
      ", " +
      String(x2 - bend) +
      " " +
      String(b.y) +
      ", " +
      String(x2) +
      " " +
      String(b.y)
    );
  }
  const lift = Math.min(a.y, b.y) - 64;
  return (
    "M " +
    String(a.x) +
    " " +
    String(a.y - R) +
    " C " +
    String(a.x) +
    " " +
    String(lift) +
    ", " +
    String(b.x) +
    " " +
    String(lift) +
    ", " +
    String(b.x) +
    " " +
    String(b.y - R)
  );
}

/**
 * A directed graph: nodes in columns by dependency depth, arrows from a thing to
 * whatever waits on it, and a badge on every node with the number the algorithm
 * actually reads. The arrow leaving a node is what a beat uses up, so an arrow
 * disappearing is the picture of a prerequisite being satisfied.
 */
export function GraphView({
  viewId,
  label,
  hint,
  nodes,
  edges,
  instant,
  delay = 0,
}: GraphViewProps) {
  const { spring, fade } = useMotionConfig(instant, delay);
  // Structure only: a status or a badge changing must not move a node.
  const shapeKey = nodes.map((node) => String(node.column)).join(",");

  const placement = useMemo(
    () => place(nodes),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shapeKey],
  );

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const element = wrapRef.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const available = element.clientWidth;
      if (available <= 0) return;
      setScale(Math.max(0.7, Math.min(1, available / placement.width)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [placement.width]);

  const head = (
    <div className="region__head mb-3">
      <span className="label">{label}</span>
      {hint ? <span className="hint">{hint}</span> : null}
    </div>
  );

  if (nodes.length === 0) {
    return (
      <div className="min-w-0">
        {head}
        <div className="graph-empty">empty graph</div>
      </div>
    );
  }

  const { at, width, height } = placement;
  const pointOf = new Map<string, Point>();
  nodes.forEach((node, index) => pointOf.set(node.id, at[index]));
  const statusOf = new Map<string, string>();
  nodes.forEach((node) => statusOf.set(node.id, node.status));

  const arrows = edges.flatMap((edge) => {
    const a = pointOf.get(edge.from);
    const b = pointOf.get(edge.to);
    if (!a || !b) return [];
    return [
      {
        key: edge.from + ">" + edge.to,
        from: edge.from,
        to: edge.to,
        d: pathOf(a, b),
        hot: statusOf.get(edge.from) === "current",
      },
    ];
  });

  return (
    <div className="min-w-0">
      {head}
      <div className="graph-wrap" ref={wrapRef}>
        <div className="graph-frame" style={{ width: width * scale, height: height * scale }}>
          <div
            className="graph"
            style={{ width, height, transform: "scale(" + scale + ")" }}
            data-testid={"graph-" + viewId}
            role="img"
            aria-label={label + " graph"}
          >
            <svg className="graph__edges" width={width} height={height}>
              <defs>
                <marker
                  id={"arrow-" + viewId}
                  viewBox="0 0 6 6"
                  refX="5"
                  refY="3"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path className="graph__arrow" d="M 0 0 L 6 3 L 0 6 Z" />
                </marker>
                <marker
                  id={"arrow-hot-" + viewId}
                  viewBox="0 0 6 6"
                  refX="5"
                  refY="3"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path className="graph__arrow graph__arrow--hot" d="M 0 0 L 6 3 L 0 6 Z" />
                </marker>
              </defs>
              <AnimatePresence initial={false}>
                {arrows.map((arrow) => (
                  <motion.path
                    key={arrow.key}
                    className={"graph__edge" + (arrow.hot ? " graph__edge--hot" : "")}
                    d={arrow.d}
                    markerEnd={"url(#" + (arrow.hot ? "arrow-hot-" : "arrow-") + viewId + ")"}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={fade}
                    data-testid={"graph-edge-" + arrow.from + "-" + arrow.to}
                  />
                ))}
              </AnimatePresence>
            </svg>
            {nodes.map((node, index) => (
              <motion.div
                key={node.id}
                layout
                transition={spring}
                className={"graph-node" + (node.status ? " graph-node--" + node.status : "")}
                style={{ left: at[index].x - R, top: at[index].y - R }}
                data-testid={"graph-node-" + node.id}
                data-status={node.status || "plain"}
              >
                {node.label}
                {node.degree >= 0 ? (
                  <span className="graph-node__badge" data-testid={"graph-degree-" + node.id}>
                    {node.degree}
                  </span>
                ) : null}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
