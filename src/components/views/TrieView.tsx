import { useMemo } from "react";
import { motion } from "motion/react";
import { useMotionConfig } from "../../lib/motion";

export interface TrieNodeSpec {
  /** Stable id: the node's index in the plan's flat arrays. */
  id: string;
  /** The character that leads to this node. Empty for the root. */
  ch: string;
  /** Index of the parent, or -1 for the root. */
  parent: number;
  /** True when a word ends here. */
  ends: boolean;
  /** "unvisited" | "path" | "current", or "" for plain. */
  status: string;
}

export interface TrieViewProps {
  viewId: string;
  label: string;
  hint?: string;
  nodes: TrieNodeSpec[];
  instant?: boolean;
  delay?: number;
}

const NODE = 44;
const COL = 66;
const ROW = 84;

interface Placement {
  xs: number[];
  depth: number[];
  width: number;
  height: number;
}

/**
 * Positions every node once, from the trie's shape. A leaf takes the next free
 * column, and a parent sits at the middle of its children, so a chain of single
 * children stays in one column - the word reads straight down - and a branch opens
 * out. The shape does not change during a run, so a node never moves as steps play.
 */
function place(nodes: TrieNodeSpec[]): Placement {
  const xs = new Array<number>(nodes.length).fill(0);
  const depth = new Array<number>(nodes.length).fill(0);
  const kids: number[][] = nodes.map(() => []);
  nodes.forEach((node, index) => {
    if (node.parent >= 0 && node.parent < nodes.length) kids[node.parent].push(index);
  });

  // xs holds column numbers; the render multiplies by COL for pixels.
  let cursor = 0;
  const walk = (index: number, level: number): number => {
    depth[index] = level;
    if (kids[index].length === 0) {
      xs[index] = cursor;
      cursor += 1;
      return xs[index];
    }
    let sum = 0;
    for (const kid of kids[index]) sum += walk(kid, level + 1);
    xs[index] = sum / kids[index].length;
    return xs[index];
  };
  if (nodes.length > 0) walk(0, 0);

  let deepest = 0;
  for (const level of depth) deepest = Math.max(deepest, level);
  const right = nodes.reduce((far, _node, index) => Math.max(far, xs[index]), 0);
  return { xs, depth, width: (right + 1) * COL, height: (deepest + 1) * ROW };
}

/**
 * A trie: one node per character, an edge from each node to the characters that
 * follow it, and a ring under the nodes where a word ends. The word is read by
 * following the nodes down from the root, so a shared prefix is a shared path and
 * costs nothing to add twice.
 */
export function TrieView({ viewId, label, hint, nodes, instant, delay = 0 }: TrieViewProps) {
  const { spring } = useMotionConfig(instant, delay);
  // Structure only: a status or a word-end flag changing must not move a node.
  const shapeKey = nodes.map((node) => String(node.parent)).join(",");

  const placement = useMemo(
    () => place(nodes),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shapeKey],
  );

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
        <div className="trie-empty">empty trie</div>
      </div>
    );
  }

  const { xs, depth, width, height } = placement;
  const cx = (index: number) => xs[index] * COL + NODE / 2;
  const cy = (index: number) => depth[index] * ROW + NODE / 2;

  return (
    <div className="min-w-0">
      {head}
      <div className="trie-wrap">
        <div
          className="trie"
          style={{ width, height }}
          data-testid={"trie-" + viewId}
          role="img"
          aria-label={label + " trie"}
        >
          <svg className="trie__edges" width={width} height={height}>
            {nodes.map((node, index) =>
              node.parent < 0 ? null : (
                <line
                  key={"e" + String(index)}
                  className="trie__edge"
                  x1={cx(node.parent)}
                  y1={cy(node.parent) + NODE / 2 - 2}
                  x2={cx(index)}
                  y2={cy(index) - NODE / 2 + 2}
                />
              ),
            )}
          </svg>
          {nodes.map((node, index) => (
            <motion.div
              key={node.id}
              layout
              transition={spring}
              className={
                "trie-node" +
                (node.status ? " trie-node--" + node.status : "") +
                (node.ends ? " trie-node--ends" : "")
              }
              style={{ left: xs[index] * COL, top: depth[index] * ROW }}
              data-testid={"trie-node-" + String(index)}
              data-status={node.status || "plain"}
              data-ends={node.ends ? "yes" : "no"}
            >
              {node.ch}
              <span className="trie-node__end" aria-hidden="true" />
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
