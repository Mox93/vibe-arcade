import { motion, useReducedMotion } from "motion/react";
import { PLAYER_COLORS } from "./players";

export function CoinFlip({
  firstName,
  firstIndex,
}: {
  firstName: string;
  firstIndex: number;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-col items-center gap-2">
      <motion.div
        aria-hidden
        initial={reduce ? false : { rotateY: 1440 }}
        animate={{ rotateY: 0 }}
        transition={{ duration: 1, ease: "easeOut" }}
        style={{ transformPerspective: 600 }}
        className="bg-candy-yellow text-candy-ink grid size-16 place-items-center rounded-full text-3xl font-extrabold shadow-[0_4px_0_rgba(43,27,77,.3)]"
      >
        ★
      </motion.div>
      <p className="text-lg font-extrabold">
        <span style={{ color: PLAYER_COLORS[firstIndex] }}>{firstName}</span>{" "}
        goes first!
      </p>
    </div>
  );
}
