import { AnimatePresence, motion } from "motion/react";
import type { ViewNode } from "../../lib/trace";
import { useMotionConfig } from "../../lib/motion";

export interface LinkedViewProps {
  viewId: string;
  label: string;
  hint?: string;
  /** One per node, in the order the nodes were created. */
  nodes: ViewNode[];
  /** For each node, the index of the node it points at, or -1 for null. */
  next: number[];
  /** Named pointers: a node index, or -1 for "points at null". */
  pointers?: Array<{ name: string; index: number }>;
  /** Which pointer is the actor at this beat. Defaults to the last one. */
  actor?: string;
  instant?: boolean;
  delay?: number;
}

const NODE_W = 64;
const NODE_H = 44;
const GAP = 60;
const ARC = 44;
const STUB_W = 56;
const STEP = NODE_W + GAP;

/**
 * A linked list, drawn as nodes joined by arrows.
 *
 * The arrows are the point: each one is a path from the right edge of a node to
 * the left edge of the node it points at, read from the trace, so a node that
 * points backwards gets an arc over the row and a node that points at nothing
 * gets an arrow into the `null` stub. Nodes keep their place; when a beat flips
 * a pointer, only the arrow moves.
 */
export function LinkedView({
  viewId,
  label,
  hint,
  nodes,
  next,
  pointers = [],
  actor,
  instant,
  delay = 0,
}: LinkedViewProps) {
  const { spring } = useMotionConfig(instant, delay);
  const empty = nodes.length === 0;
  const stubLeft = nodes.length * STEP;
  const width = stubLeft + STUB_W;
  // Every node that points at nothing gets its own depth and its own landing
  // spot on the stub, so two null pointers nest instead of crossing.
  // The node furthest left gets the deepest arc, so the arcs nest: a shallower
  // arc never has to cross a deeper one on its way to the stub.
  const nullIndices: number[] = [];
  for (let i = 0; i < nodes.length; i += 1) {
    if ((next[i] ?? -1) < 0) nullIndices.push(i);
  }
  const nullRank = new Map<number, number>();
  nullIndices.forEach((index, position) => {
    nullRank.set(index, nullIndices.length - 1 - position);
  });
  const nulls = nullIndices.length;
  const deepest = Math.max(0, nulls - 1);
  const height = ARC + NODE_H + ARC + 10 + deepest * 16;
  const midY = ARC + NODE_H / 2;

  // Any number of pointers may be declared. One is the actor - the one that moved
  // on this beat - and it takes the accent; the rest are muted.
  const actorName = actor ?? pointers[pointers.length - 1]?.name ?? "";
  const at = (name: string): number => pointers.find((p) => p.name === name)?.index ?? -1;
  const stateOf = (index: number): string => {
    if (index < 0) return "";
    if (index === at(actorName)) return "current";
    return pointers.some((p) => p.name !== actorName && p.index === index) ? "done" : "";
  };

  const arrowGeom = (from: number): { d: string; end: [number, number]; tan: [number, number] } => {
    const to = next[from] ?? -1;
    const top = ARC;
    const bottom = ARC + NODE_H;
    const cx1 = from * STEP + NODE_W / 2;
    // A pointer at nothing leaves the node underneath the row, so it never
    // crosses the nodes it is passing, and lands in the null stub.
    if (to < 0) {
      const rank = nullRank.get(from) ?? 0;
      const stubCx = stubLeft + 10 + rank * 14;
      const depth = bottom + ARC * 0.6 + rank * 16;
      return {
        end: [stubCx, bottom + 4],
        tan: [0, -1],
        d:
        "M " +
        String(cx1) +
        " " +
        String(bottom) +
        " C " +
        String(cx1) +
        " " +
        String(depth) +
        ", " +
        String(stubCx) +
        " " +
        String(depth) +
        ", " +
        String(stubCx) +
        " " +
        String(bottom + 4),
      };
    }
    const cx2 = to * STEP + NODE_W / 2;
    // Forward: along the row into the target's left edge. Backward: over the top
    // and down into the target, which is the shape of a reversed pointer.
    if (to > from) {
      const sx = from * STEP + NODE_W;
      const ex = to * STEP - 3;
      return {
        end: [ex, midY],
        tan: [1, 0],
        d:
        "M " +
        String(sx) +
        " " +
        String(midY) +
        " C " +
        String(sx + 24) +
        " " +
        String(midY) +
        ", " +
        String(ex - 24) +
        " " +
        String(midY) +
        ", " +
        String(ex) +
        " " +
        String(midY),
      };
    }
    return {
      end: [cx2, top - 2],
      tan: [0, 1],
      d:
      "M " +
      String(cx1) +
      " " +
      String(top) +
      " C " +
      String(cx1) +
      " " +
      String(top - ARC) +
      ", " +
      String(cx2) +
      " " +
      String(top - ARC) +
      ", " +
      String(cx2) +
      " " +
      String(top - 2),
    };
  };
  const arrow = (from: number): string => arrowGeom(from).d;
  /** The head is its own triangle: tip on the path's end, base back along the end tangent. */
  const HEAD_L = 9;
  const HEAD_W = 9;
  const head = (from: number): string => {
    const { end, tan } = arrowGeom(from);
    const [ex, ey] = end;
    const [tx, ty] = tan;
    const bx = ex - tx * HEAD_L;
    const by = ey - ty * HEAD_L;
    const nx = -ty * (HEAD_W / 2);
    const ny = tx * (HEAD_W / 2);
    const f = (n: number) => String(Math.round(n * 100) / 100);
    return "M " + f(ex) + " " + f(ey) + " L " + f(bx + nx) + " " + f(by + ny) + " L " + f(bx - nx) + " " + f(by - ny) + " Z";
  };

  return (
    <div className="min-w-0">
      <div className="region__head mb-3">
        <span className="label">{label}</span>
        {hint ? <span className="hint">{hint}</span> : null}
      </div>
      <div className="list" data-testid={"list-" + viewId} style={{ width, height }}>
        {empty ? (
          <div className="list__empty">empty</div>
        ) : (
          <>
            <svg className="list__arrows" width={width} height={height} aria-hidden="true">
              <AnimatePresence initial={false}>
                {nodes.map((node, i) => (
                  <motion.path
                    key={node.id}
                    className={
                      stateOf(i) === "done"
                        ? "list__arrow list__arrow--done"
                        : stateOf(i) === "current"
                          ? "list__arrow list__arrow--current"
                          : "list__arrow"
                    }
                    data-testid={"arrow-" + node.id}
                    data-to={String(next[i] ?? -1)}
                    initial={{ opacity: 0, d: arrow(i) }}
                    animate={{ opacity: 1, d: arrow(i) }}
                    exit={{ opacity: 0 }}
                    transition={spring}
                  />
                ))}
              </AnimatePresence>
              <AnimatePresence initial={false}>
                {nodes.map((node, i) => (
                  <motion.path
                    key={"head-" + node.id}
                    className={
                      stateOf(i) === "done"
                        ? "list__head list__head--done"
                        : stateOf(i) === "current"
                          ? "list__head list__head--current"
                          : "list__head"
                    }
                    data-testid={"head-" + node.id}
                    initial={{ opacity: 0, d: head(i) }}
                    animate={{ opacity: 1, d: head(i) }}
                    exit={{ opacity: 0 }}
                    transition={spring}
                  />
                ))}
              </AnimatePresence>
            </svg>
            {nodes.map((node, i) => (
              <div
                key={node.id}
                className={
                  stateOf(i) === "current"
                    ? "list__node list__node--current"
                    : stateOf(i) === "done"
                      ? "list__node list__node--done"
                      : "list__node"
                }
                data-testid={"list-node-" + node.id}
                data-state={stateOf(i)}
                style={{ left: i * STEP, top: ARC, width: NODE_W, height: NODE_H }}
              >
                {node.label}
              </div>
            ))}
            <div
              className="list__stub"
              data-testid={"list-null-" + viewId}
              style={{ left: stubLeft, top: ARC, width: STUB_W, height: NODE_H }}
            >
              null
            </div>
            {pointers.map((pointer) =>
              pointer.index < 0 ? null : (
                <div
                  key={pointer.name}
                  className="list__pointer"
                  data-testid={"list-pointer-" + pointer.name}
                  data-pointer={pointer.name}
                  data-actor={pointer.name === actorName ? "true" : "false"}
                  style={{ left: pointer.index * STEP + NODE_W / 2 }}
                >
                  <span className="list__pointer-name">{pointer.name}</span>
                  <span className="list__pointer-stem" />
                </div>
              ),
            )}
          </>
        )}
      </div>
    </div>
  );
}
