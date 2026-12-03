import { AnimatePresence, motion } from "motion/react";
import type { ViewItem } from "../../lib/trace";
import { useMotionConfig } from "../../lib/motion";

export interface QueueViewProps {
  viewId: string;
  label: string;
  hint?: string;
  items: ViewItem[];
  instant?: boolean;
  delay?: number;
}

/**
 * A queue drawn as a horizontal well: the front on the left, the back on the
 * right. Items slide in at the back and leave from the front, and the rest shift
 * along, so a dequeue looks like the queue advancing rather than a list being
 * rewritten.
 */
export function QueueView({ viewId, label, hint, items, instant, delay = 0 }: QueueViewProps) {
  const { spring } = useMotionConfig(instant, delay);
  const empty = items.length === 0;

  return (
    <div className="min-w-0">
      <div className="region__head mb-3">
        <span className="label">{label}</span>
        {hint ? <span className="hint">{hint}</span> : null}
      </div>
      <div className={empty ? "queue queue--empty" : "queue"} data-testid={"queue-" + viewId}>
        <span className="queue__end">front</span>
        <div className="queue__track">
          <AnimatePresence initial={false}>
            {items.map((item, index) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={spring}
                className={index === 0 ? "queue__item queue__item--front" : "queue__item"}
              >
                {String(item.value)}
              </motion.div>
            ))}
          </AnimatePresence>
          {empty ? <span className="queue__empty">empty</span> : null}
        </div>
        <span className="queue__end">back</span>
      </div>
    </div>
  );
}
