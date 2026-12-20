import confetti from "canvas-confetti";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { bob } from "~/lib/motion";
import { CodeReveal } from "./CodeReveal";
import { History } from "./History";
import { SizePicker } from "./SizePicker";
import { duelClient, type DuelView } from "./client";
import { PLAYER_COLORS } from "./players";
import { playDuelSound } from "./sounds";

const send = duelClient.send;
const COLORS = ["#ff4fa3", "#14c9b8", "#ffd23f"];
const burst = (o: confetti.Options) =>
  confetti({
    shapes: ["star"],
    colors: COLORS,
    disableForReducedMotion: true,
    ...o,
  });

export function Finished({ st }: { st: DuelView }) {
  const reduce = useReducedMotion();
  const me = st.you;
  const pl = st.players;
  const opp = pl[1 - me];
  const r = st.result!;
  const won = r.type === "win" && r.winner === me;
  const [pick, setPick] = useState<4 | 5 | null>(null);
  const next = pick ?? st.slots;

  // Once per game end: keyed on primitives, so later broadcasts (rematch clicks, reconnects) don't refire it.
  const key = `${st.status}:${r.type}:${r.winner}:${me}`;
  useEffect(() => {
    if (r.type === "draw" || r.winner === me) playDuelSound("win");
    else playDuelSound("lose");
    if (r.type === "draw") {
      burst({
        particleCount: 100,
        angle: 60,
        spread: 70,
        origin: { x: 0, y: 0.7 },
      });
      burst({
        particleCount: 100,
        angle: 120,
        spread: 70,
        origin: { x: 1, y: 0.7 },
      });
    } else if (r.winner === me)
      burst({ particleCount: 160, spread: 90, origin: { y: 0.6 } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const text =
    r.type === "draw"
      ? "It's a draw!"
      : won
        ? "You win! 🏆"
        : `${pl[r.winner!].nickname} wins!`;
  const isWinner = (i: number) => r.type === "draw" || r.winner === i;

  return (
    <>
      <motion.p
        initial={reduce ? false : { scale: 0 }}
        animate={reduce ? {} : { scale: 1, y: [0, -12, 0] }}
        transition={{
          scale: { type: "spring" },
          y: { repeat: Infinity, duration: 1 },
        }}
        className="text-center text-4xl font-extrabold"
      >
        {text}
      </motion.p>
      {[0, 1].map((i) => (
        <CodeReveal
          key={i}
          name={pl[i].nickname}
          secret={pl[i].secret ?? []}
          color={PLAYER_COLORS[i]}
          winner={isWinner(i)}
        />
      ))}
      <History players={pl} me={me} canCopy={false} />
      {pl[me].rematch ? (
        <div className="space-y-3">
          <motion.p
            {...bob(reduce)}
            className="text-center text-lg font-extrabold"
          >
            Waiting for {opp.nickname}… ({st.rematchSlots} slots)
          </motion.p>
          <button className="btn bg-candy-teal w-full" disabled>
            Rematch
          </button>
        </div>
      ) : opp.rematch ? (
        <div className="space-y-3">
          <p className="text-center text-lg font-extrabold">
            {opp.nickname} wants a rematch with {st.rematchSlots} slots!
          </p>
          <button
            className="btn bg-candy-teal w-full"
            onClick={() => send({ type: "game:rematch" })}
          >
            Accept rematch
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <SizePicker value={next} onChange={setPick} />
          <button
            className="btn bg-candy-teal w-full"
            onClick={() => send({ type: "game:rematch", slots: next })}
          >
            Rematch
          </button>
        </div>
      )}
    </>
  );
}
