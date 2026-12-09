import { motion, useReducedMotion } from "motion/react";
import { popKeyframes } from "~/lib/motion";
import { pipKinds, pipLabel } from "./pips";

const KIND = {
  exact: "bg-candy-ink",
  misplaced: "border-2 border-candy-ink bg-white",
  unused: "bg-candy-ink/10",
};

/** Always `total` pips so rows align. Solid = exact, ringed = misplaced (color-blind safe). */
export function FeedbackPips({ exact, misplaced, total, animate }: { exact: number; misplaced: number; total: number; animate?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <span role="img" aria-label={pipLabel(exact, misplaced)} className="grid w-11 shrink-0 grid-cols-3 gap-1">
      {pipKinds(exact, misplaced, total).map((k, i) => (
        <motion.span
          key={i}
          className={`size-3 rounded-full ${KIND[k]}`}
          {...(animate && !reduce && k !== "unused"
            ? { animate: { scale: popKeyframes }, transition: { delay: i * 0.08, duration: 0.4 } }
            : {})}
        />
      ))}
    </span>
  );
}
