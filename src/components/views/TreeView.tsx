import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { useMotionConfig } from "../../lib/motion";

export interface TreeNodeSpec {
  /** Stable id: the node's index in the plan's flat arrays. */
  id: string;
  value: string | number;
  /** Index of the left child, or -1. */
  left: number;
  /** Index of the right child, or -1. */
  right: number;
  /** "unvisited" | "queued" | "visited" | "current" | "pruned", or "" for plain. */
  status: string;
}

export interface TreeViewProps {
  viewId: string;
  label: string;
  hint?: string;
  nodes: TreeNodeSpec[];
  /** Index of the root, or -1 for an empty tree. */
  root: number;
  instant?: boolean;
  delay?: number;
}

const NODE = 46;
const COL = 68;
const ROW = 82;

interface Placement {
  xs: number[];
  depth: number[];
  edges: Array<{ from: number; to: number }>;
  width: number;
  height: number;
}

/**
 * Positions every node once, from the tree's shape: x is the node's position in
 * an in-order walk, so a parent sits between its subtrees and no two nodes share
 * a column; y is its depth. The shape does not change during a run, so the
 * layout depends on the structure only and nodes never jump as steps play.
 */
function place(nodes: TreeNodeSpec[], root: number): Placement {
  const xs = new Array<number>(nodes.length).fill(0);
  const depth = new Array<number>(nodes.length).fill(0);
  const edges: Array<{ from: number; to: number }> = [];
  let cursor = 0;

  const walk = (index: number, level: number) => {
    if (index < 0 || index >= nodes.length) return;
    const node = nodes[index];
    walk(node.left, level + 1);
    xs[index] = cursor++;
    depth[index] = level;
    walk(node.right, level + 1);
    if (node.left >= 0) edges.push({ from: index, to: node.left });
    if (node.right >= 0) edges.push({ from: index, to: node.right });
  };
  walk(root, 0);

  return {
    xs,
    depth,
    edges,
    width: Math.max(1, cursor) * COL,
    height: (nodes.length === 0 ? 1 : Math.max(...depth) + 1) * ROW,
  };
}

export function TreeView({ viewId, label, hint, nodes, root, instant, delay = 0 }: TreeViewProps) {
  const { spring } = useMotionConfig(instant, delay);
  // Structure only: value and status changes must not move a node.
  const shapeKey = nodes.map((node) => node.left + ":" + node.right).join(",") + "@" + root;

  const placement = useMemo(
    () => place(nodes, root),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shapeKey],
  );

  // A wide tree shrinks to fit its panel instead of scrolling out of view. It
  // stops shrinking at 0.65, below which the wrapper scrolls horizontally.
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const element = wrapRef.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const available = element.clientWidth;
      if (available <= 0) return;
      setScale(Math.max(0.65, Math.min(1, available / placement.width)));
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

  if (nodes.length === 0 || root < 0) {
    return (
      <div className="min-w-0">
        {head}
        <div className="tree-empty">empty tree</div>
      </div>
    );
  }

  const { xs, depth, edges, width, height } = placement;
  const cx = (index: number) => xs[index] * COL + NODE / 2;
  const cy = (index: number) => depth[index] * ROW + NODE / 2;

  return (
    <div className="min-w-0">
      {head}
      <div className="tree-wrap" ref={wrapRef}>
        <div className="tree-frame" style={{ width: width * scale, height: height * scale }}>
          <div
            className="tree"
            style={{ width, height, transform: "scale(" + scale + ")" }}
            data-testid={"tree-" + viewId}
            role="img"
            aria-label={label + " tree"}
          >
            <svg className="tree__edges" width={width} height={height}>
              {edges.map((edge, i) => (
                <line
                  key={i}
                  className="tree__edge"
                  x1={cx(edge.from)}
                  y1={cy(edge.from) + NODE / 2 - 2}
                  x2={cx(edge.to)}
                  y2={cy(edge.to) - NODE / 2 + 2}
                />
              ))}
            </svg>
            {nodes.map((node, index) => (
              <motion.div
                key={node.id}
                layout
                transition={spring}
                className={"tree-node" + (node.status ? " tree-node--" + node.status : "")}
                style={{ left: xs[index] * COL, top: depth[index] * ROW }}
                data-testid={"node-" + index}
                data-status={node.status || "plain"}
              >
                <span className="tree-node__side tree-node__side--less" aria-hidden="true">
                  &#8249;
                </span>
                {String(node.value)}
                <span className="tree-node__side tree-node__side--more" aria-hidden="true">
                  &#8250;
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
