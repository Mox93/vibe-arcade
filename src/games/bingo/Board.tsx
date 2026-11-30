import { motion, useReducedMotion } from "motion/react";

interface Props {
  cells: (number | null)[];
  called?: Set<number>;
  color: string;
  onTap?: (n: number, i: number) => void;
  disabled?: boolean;
  dim?: boolean;
  highlight?: Set<number>;
  placing?: boolean;
  shuffleKey?: number;
}

// Only transform + opacity are animated, so it stays smooth on phones.
export function Board({
  cells,
  called,
  color,
  onTap,
  disabled,
  dim,
  highlight,
  placing,
  shuffleKey = 0,
}: Props) {
  const reduce = useReducedMotion();
  return (
    <div
      className={`grid grid-cols-5 gap-2 transition-opacity ${dim ? "opacity-60" : ""}`}
    >
      {cells.map((n, i) => {
        const hit = n != null && !!called?.has(n);
        const lit = highlight?.has(i);
        return (
          <motion.button
            key={`${shuffleKey}-${i}`} /* new key on randomize => tiles flip in again */
            layout={!reduce}
            initial={
              reduce
                ? false
                : shuffleKey
                  ? { rotateY: 90, scale: 0.6, opacity: 0 }
                  : { scale: 0.6, opacity: 0 }
            }
            animate={
              hit && !reduce
                ? { rotateY: 0, scale: [1, 1.35, 0.85, 1], opacity: 1 }
                : { rotateY: 0, scale: 1, opacity: 1 }
            }
            transition={
              shuffleKey && !reduce
                ? { delay: i * 0.025, type: "spring", bounce: 0.5 }
                : { duration: 0.35 }
            }
            whileTap={reduce ? undefined : { scale: 0.9 }}
            disabled={
              disabled || !onTap || (placing ? false : n == null || hit)
            }
            onClick={() => onTap?.(n as number, i)}
            style={hit ? { background: color, color: "white" } : undefined}
            className={`relative aspect-square overflow-hidden rounded-2xl border-4 text-xl font-extrabold ${lit ? "ring-4 ring-candy-yellow" : ""} ${hit ? "border-transparent" : "border-candy-ink/15 bg-white"}`}
          >
            {n ?? ""}
            {lit && (
              <span className="shimmer pointer-events-none absolute inset-0" />
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
