import { motion, useReducedMotion } from "motion/react";
import { pulse, SHAKE_X } from "~/lib/motion";

/** Polite live region announcing whose turn it is. */
export function TurnStatus({
  me,
  turn,
  names,
  equalizer,
}: {
  me: number;
  turn: number;
  names: string[];
  equalizer: boolean;
}) {
  const reduce = useReducedMotion();
  const mine = turn === me;
  const eqMine = equalizer && mine;
  const text = eqMine
    ? "⚡ Equalizer! Match their code to draw"
    : equalizer
      ? `⚡ ${names[turn]} has one last guess`
      : mine
        ? "Your turn: build a guess!"
        : `${names[turn]}'s turn`;
  return (
    <div aria-live="polite" className="text-center">
      <motion.p
        key={`${turn}-${equalizer}`}
        {...(eqMine
          ? reduce
            ? {}
            : { animate: { x: SHAKE_X }, transition: { duration: 0.35 } }
          : pulse(reduce, mine))}
        className={`text-xl font-extrabold ${eqMine ? "bg-candy-yellow text-candy-ink inline-block rounded-xl px-3 py-2" : ""}`}
      >
        {text}
      </motion.p>
    </div>
  );
}
