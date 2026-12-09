import { motion, useReducedMotion } from "motion/react";
import { rowIn } from "~/lib/motion";
import { FeedbackPips } from "./FeedbackPips";
import { Peg } from "./Peg";

/** One past guess. Tap the row to copy it, a single peg to use just that color. */
export function GuessRow({
  index, guess, exact, misplaced, nums, canCopy, drag, animate, onCopy, onPickColor,
}: {
  index: number;
  guess: number[];
  exact: number;
  misplaced: number;
  nums: boolean;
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
        className={`flex items-center gap-1.5 rounded-2xl border-4 border-candy-ink/15 bg-white px-2 py-1.5 ${canCopy ? "cursor-pointer hover:bg-candy-bg" : ""}`}
      >
        {canCopy ? (
          <button
            type="button"
            aria-label={`Copy guess ${index} into your slots`}
            onClick={(e) => {
              e.stopPropagation();
              onCopy?.();
            }}
            className="grid size-6 shrink-0 place-items-center rounded-full bg-candy-ink/10 text-xs font-extrabold"
          >
            {index}
          </button>
        ) : (
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-candy-ink/10 text-xs font-extrabold">{index}</span>
        )}
        <div className="flex flex-1 justify-center gap-1">
          {guess.map((c, j) => (
            <Peg
              key={j}
              n={c}
              size="sm"
              nums={nums}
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
        <FeedbackPips exact={exact} misplaced={misplaced} total={guess.length} />
      </div>
    </motion.li>
  );
}
