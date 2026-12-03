import { motion, type Transition } from "motion/react";

/**
 * A ring that fades out over an element that just changed.
 *
 * `token` is the step it belongs to; a new token remounts the ring and replays
 * the animation, so the same element can pulse once per change.
 */
export function Pulse({ token, transition }: { token: number; transition: Transition }) {
  if (token === 0) return null;
  return (
    <motion.span
      key={token}
      className="pulse"
      initial={{ opacity: 0.5, scale: 1 }}
      animate={{ opacity: 0, scale: 1.14 }}
      transition={{ ...transition, duration: transition.duration === 0 ? 0 : 0.45 }}
      aria-hidden="true"
    />
  );
}
