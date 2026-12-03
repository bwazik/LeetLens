import { AnimatePresence, motion } from "motion/react";
import type { ViewNode } from "../../lib/trace";
import { useMotionConfig } from "../../lib/motion";

export interface MapViewProps {
  viewId: string;
  label: string;
  hint?: string;
  nodes: ViewNode[];
  /** Declared by the plan: a set is a map with one column, and it stays one when empty. */
  shape?: "map" | "set";
  instant?: boolean;
  delay?: number;
}

/**
 * A Map or a Set, drawn as a table of rows: a key on the left, the value it
 * holds on the right, and nothing else.
 *
 * The point is to make the two moves visible, because a reader who has not used
 * a set cannot picture it: an insert makes a row appear (from the left, so the
 * table reads as growing), and a lookup lights the row it found (accent ring,
 * accent key) for as long as the state says so. A set is the same table with one
 * column, so the shape is learned once.
 *
 * Rows are keyed by the node's own id - the key or the member - so a row keeps
 * its identity when rows above it come or go, and `layout` moves it rather than
 * redrawing it.
 */
export function MapView({
  viewId,
  label,
  hint,
  nodes,
  shape = "map",
  instant,
  delay = 0,
}: MapViewProps) {
  const { spring } = useMotionConfig(instant, delay);
  const empty = nodes.length === 0;
  const isSet = shape === "set";

  return (
    <div className="min-w-0 map-view">
      <div className="region__head mb-3">
        <span className="label">{label}</span>
        {hint ? <span className="hint">{hint}</span> : null}
      </div>
      <div
        className={isSet ? "map map--set" : "map"}
        data-testid={"map-" + viewId}
        data-shape={isSet ? "set" : "map"}
      >
        <div className="map__head">
          <span>{isSet ? "member" : "key"}</span>
          {isSet ? null : <span>value</span>}
        </div>
        <AnimatePresence initial={false}>
          {nodes.map((node) => (
            <motion.div
              key={node.id}
              layout
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={spring}
              className={node.state === "hit" ? "map__row map__row--hit" : "map__row"}
              data-testid={"map-row-" + node.id}
              data-state={node.state ?? ""}
            >
              <span className="map__key">{node.label}</span>
              {isSet ? null : (
                <>
                  <span className="map__arrow">&#8594;</span>
                  <span className="map__value">{node.detail ?? ""}</span>
                </>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        {empty ? <div className="map__empty">empty</div> : null}
      </div>
    </div>
  );
}
