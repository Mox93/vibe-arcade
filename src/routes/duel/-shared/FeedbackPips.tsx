import { motion, useReducedMotion } from "motion/react";
import { popKeyframes } from "~/lib/motion";
import { diceLayout, pipKinds, pipLabel } from "./pips";

const KIND = {
  exact: "bg-fg",
  misplaced: "border-2 border-fg bg-card",
  unused: "bg-fg/10",
};

// All pegs are 12px. The 44px box keeps rows aligned; padding shrinks the grid to 32px (2x2, 8px gap) or 36px (3x3, touching).
const GRID = {
  2: "grid-cols-2 grid-rows-2 gap-2 p-1.5",
  3: "grid-cols-3 grid-rows-3 p-1",
};

/** Pips laid out like a dice face in a fixed square (4 = spaced 2x2, 5 = touching corners + center). Solid = exact, ringed = misplaced (color-blind safe). */
export function FeedbackPips({
  exact,
  misplaced,
  total,
  animate,
}: {
  exact: number;
  misplaced: number;
  total: number;
  animate?: boolean;
}) {
  const reduce = useReducedMotion();
  const kinds = pipKinds(exact, misplaced, total);
  const { side, cells } = diceLayout(total);
  return (
    <span
      role="img"
      aria-label={pipLabel(exact, misplaced)}
      className={`grid size-11 shrink-0 ${GRID[side]}`}
    >
      {Array.from({ length: side * side }, (_, cell) => {
        const i = cells.indexOf(cell);
        if (i < 0) return <span key={cell} />;
        const k = kinds[i];
        return (
          <motion.span
            key={cell}
            className={`rounded-full ${KIND[k]}`}
            {...(animate && !reduce && k !== "unused"
              ? {
                  animate: { scale: popKeyframes },
                  transition: { delay: i * 0.08, duration: 0.4 },
                }
              : {})}
          />
        );
      })}
    </span>
  );
}
