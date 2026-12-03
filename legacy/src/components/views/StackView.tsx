import { AnimatePresence, motion } from "motion/react";
import type { ViewItem } from "../../lib/trace";
import { useMotionConfig } from "../../lib/motion";
import { Pulse } from "./Pulse";

export interface StackViewProps {
  viewId: string;
  label: string;
  items: ViewItem[];
  instant?: boolean;
  delay?: number;
  pulseToken?: number;
  hint?: string;
}

/**
 * A stack drawn as a well: a tall container with full-width bars resting on its
 * floor, so the height of the stack and the item on top are both visible. Bars
 * move in and out of the well with the spring instead of resizing in place.
 *
 * Every stack is the same width (CSS), so two wells read as a pair. Nothing
 * here knows which problem it is drawing.
 */
export function StackView({
  viewId,
  label,
  items,
  instant,
  delay = 0,
  pulseToken = 0,
  hint,
}: StackViewProps) {
  const { spring } = useMotionConfig(instant, delay);
  const topIndex = items.length - 1;
  const empty = items.length === 0;

  return (
    <div className="stack-view">
      <div className="mb-2 flex items-baseline gap-2">
        <span className="label">{label}</span>
        {hint ? <span className="hint">{hint}</span> : null}
        <span className="t-xs faint">top &#8593;</span>
      </div>

      <div className={empty ? "stack stack--empty" : "stack"} data-testid={"stack-" + viewId}>
        <AnimatePresence initial={false}>
          {items.map((item, idx) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -28 }}
              transition={spring}
              className={idx === topIndex ? "stack__item stack__item--top" : "stack__item"}
            >
              <span className="stack__value">
                {String(item.value) === "" ? '""' : String(item.value)}
              </span>
              {/* One ring that travels to the new top of the stack, instead of a
                  border that switches on per item. */}
              {idx === topIndex ? (
                <motion.span
                  layoutId={viewId + ":top"}
                  className="top-ring"
                  transition={spring}
                  aria-hidden="true"
                />
              ) : null}
              {idx === topIndex ? <Pulse token={pulseToken} transition={spring} /> : null}
            </motion.div>
          ))}
        </AnimatePresence>
        {empty ? <span className="stack__empty">empty</span> : null}
      </div>
    </div>
  );
}
