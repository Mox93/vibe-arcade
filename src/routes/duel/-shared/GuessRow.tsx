import { motion, useReducedMotion } from "motion/react";
import { rowIn } from "~/lib/motion";
import { FeedbackPips } from "./FeedbackPips";
import { Peg } from "./Peg";

/** One past guess. Tap the row to copy it, a single peg to use just that color. */
export function GuessRow({
  index,
  guess,
  exact,
  misplaced,
  canCopy,
  drag,
  animate,
  onCopy,
  onPickColor,
}: {
  index: number;
  guess: number[];
  exact: number;
  misplaced: number;
  canCopy: boolean;
  drag?: boolean;
  animate?: boolean;
  onCopy?: () => void;
  onPickColor?: (c: number) => void;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.li {...(animate ? rowIn(reduce) : {})}>
      <div
        draggable={drag}
        onDragStart={
          drag
            ? (e) => {
                e.dataTransfer.setData("text/plain", `g:${guess.join(",")}`);
                e.dataTransfer.effectAllowed = "copy";
              }
            : undefined
        }
        onClick={canCopy ? onCopy : undefined}
        className={`border-fg/15 bg-card flex items-center gap-1.5 rounded-2xl border-4 px-2 py-1.5 ${canCopy ? "hover:bg-candy-bg cursor-pointer" : ""}`}
      >
        {canCopy ? (
          <button
            type="button"
            aria-label={`Copy guess ${index} into your slots`}
            onClick={(e) => {
              e.stopPropagation();
              onCopy?.();
            }}
            className="bg-fg/10 grid size-6 shrink-0 place-items-center rounded-full text-xs font-extrabold"
          >
            {index}
          </button>
        ) : (
          <span className="bg-fg/10 grid size-6 shrink-0 place-items-center rounded-full text-xs font-extrabold">
            {index}
          </span>
        )}
        <div className="flex flex-1 justify-center gap-1">
          {guess.map((c, j) => (
            <Peg
              key={j}
              n={c}
              size="sm"
              onClick={
                canCopy
                  ? (e) => {
                      e.stopPropagation();
                      onPickColor?.(c);
                    }
                  : undefined
              }
            />
          ))}
        </div>
        <FeedbackPips
          exact={exact}
          misplaced={misplaced}
          total={guess.length}
        />
      </div>
    </motion.li>
  );
}
