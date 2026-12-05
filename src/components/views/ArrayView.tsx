import { motion } from "motion/react";
import type { ViewItem } from "../../lib/trace";
import { useMotionConfig } from "../../lib/motion";
import { Pulse } from "./Pulse";

export interface ArrayPointer {
  /** Label shown above the cell, e.g. "i", "l", "r". */
  name: string;
  /** Cell the pointer sits on; -1 when the step did not record it. */
  index: number;
}

export interface ArrayViewProps {
  /** Unique per plan view; keeps layout ids apart. */
  viewId: string;
  items: ViewItem[];
  /** Zero or more pointers. Each label travels on its own layout id. */
  pointers?: ArrayPointer[];
  /** One tone name per item, or undefined for the neutral cell. */
  tones?: string[];
  instant?: boolean;
  delay?: number;
  pulseToken?: number;
}

export function ArrayView({
  viewId,
  items,
  pointers,
  tones,
  instant,
  delay = 0,
  pulseToken = 0,
}: ArrayViewProps) {
  const { spring } = useMotionConfig(instant, delay);

  return (
    <div className="row" role="list" aria-label="array">
      {items.map((item, idx) => {
        const here = (pointers ?? []).filter((pointer) => pointer.index === idx);
        // A hole in a recorded array arrives as an undefined item. The slot is
        // still a slot, so it draws as an empty cell and the row keeps its width.
        const key = item?.id ?? viewId + ":hole:" + String(idx);
        const hot = here.length > 0;
        return (
          <motion.div
            key={key}
            layout
            transition={spring}
            role="listitem"
            className="cell-slot"
          >
            {/* One element per pointer: when its index moves, the label travels
                to the new cell instead of blinking out here and back in there.
                Pointers sharing a cell sit side by side in the row. */}
            {here.length > 0 ? (
              <span className="pointer" aria-hidden="true">
                {here.map((pointer) => (
                  <motion.span
                    key={pointer.name}
                    layoutId={viewId + ":pointer:" + pointer.name}
                    className="pointer__label"
                    transition={spring}
                  >
                    <span>{pointer.name}</span>
                    <span>&#9660;</span>
                  </motion.span>
                ))}
              </span>
            ) : null}
            <div
              className={["cell", tones?.[idx] ? "cell--" + tones[idx] : "", hot ? "cell--hot" : ""]
                .filter(Boolean)
                .join(" ")}
            >
              {item === undefined || item === null ? "" : String(item.value)}
              {hot ? <Pulse token={pulseToken} transition={spring} /> : null}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
