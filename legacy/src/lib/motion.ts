import { useReducedMotion, type Transition } from "motion/react";

export interface MotionConfig {
  /** True when nothing should animate: reduced motion, or a multi-step jump. */
  still: boolean;
  spring: Transition;
  fade: Transition;
  /** For multi-keyframe pulses: Motion 14 springs only take two keyframes. */
  pulse: Transition;
}

/**
 * One place that decides how things move.
 *
 * - `instant` is set by the player when the user jumped more than one step:
 *   the new state must land immediately, not animate through the old one.
 * - `prefers-reduced-motion` turns every transition into a no-op.
 * - `delay` staggers several changes inside one step.
 */
export function useMotionConfig(instant?: boolean, delay = 0): MotionConfig {
  const reduced = useReducedMotion();
  const still = Boolean(instant) || Boolean(reduced);

  return {
    still,
    spring: still ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34, delay },
    fade: still ? { duration: 0 } : { duration: 0.18, delay },
    pulse: still ? { duration: 0 } : { duration: 0.3, delay, ease: "easeInOut" },
  };
}
