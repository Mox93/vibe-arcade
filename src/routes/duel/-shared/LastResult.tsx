import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { dropIn } from "~/lib/motion";
import { FeedbackPips } from "./FeedbackPips";

/** The "last called ball" analog: my latest guess result drops in. Fixed height so layout never jumps. */
export function LastResult({
  last,
  count,
  total,
}: {
  last?: { exact: number; misplaced: number };
  count: number;
  total: number;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="flex h-16 items-center justify-center">
      <AnimatePresence mode="wait">
        {last && (
          <motion.div
            key={count}
            {...dropIn(reduce)}
            exit={{ opacity: 0 }}
            className="bg-candy-yellow text-candy-ink flex items-center gap-3 rounded-full px-4 py-2 font-extrabold shadow-[0_4px_0_rgba(43,27,77,.3)] [--color-card:#fff] [--color-fg:var(--color-candy-ink)]"
          >
            <FeedbackPips
              exact={last.exact}
              misplaced={last.misplaced}
              total={total}
              animate
            />
            <span>
              {last.exact} exact · {last.misplaced} misplaced
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
