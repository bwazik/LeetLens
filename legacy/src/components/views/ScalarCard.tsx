import { motion } from "motion/react";
import { useMotionConfig } from "../../lib/motion";
import { Pulse } from "./Pulse";

export interface ScalarCardProps {
  label: string;
  value: string;
  instant?: boolean;
  delay?: number;
  pulseToken?: number;
  hint?: string;
  emphasis?: boolean;
}

export function ScalarCard({
  label,
  value,
  instant,
  delay = 0,
  pulseToken = 0,
  hint,
  emphasis,
}: ScalarCardProps) {
  const { pulse, still } = useMotionConfig(instant, delay);

  return (
    <div className="min-w-0">
      <div className="region__head mb-3">
        <span className="label">{label}</span>
        {hint ? <span className="hint">{hint}</span> : null}
      </div>
      <motion.div
        className={emphasis ? "card card--lg" : "card"}
        animate={still || pulseToken === 0 ? { scale: 1 } : { scale: [1, 1.06, 1] }}
        transition={pulse}
      >
        {value === "" ? <span className="faint">&quot;&quot;</span> : value}
        <Pulse token={pulseToken} transition={pulse} />
      </motion.div>
    </div>
  );
}
